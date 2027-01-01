import "server-only";
import { and, count, desc, eq, gte, inArray, sql } from "drizzle-orm";
import { db, schema } from "@/lib/db";
import type { SessionUser } from "@/lib/auth";

/** Posting limits: per member, per rolling 24 hours. */
export const REPORTS_PER_DAY = 5;
/** A report is hidden automatically, pending review, once this many members flag it. */
export const AUTO_HIDE_FLAGS = 3;

export const FLAG_REASON_LABEL: Record<(typeof schema.REPORT_FLAG_REASONS)[number], string> = {
  spam: "Spam or advertising",
  offensive: "Offensive or abusive",
  "wrong-info": "Wrong or dangerous information",
  other: "Something else",
};

/** How many reports this member posted in the last 24 hours. */
export async function reportsInLastDay(userId: string) {
  const since = new Date(Date.now() - 86400_000);
  const [r] = await db!.select({ n: count() }).from(schema.tripReports).where(and(eq(schema.tripReports.userId, userId), gte(schema.tripReports.createdAt, since)));
  return r?.n ?? 0;
}

/** Record a member's flag. Returns false when they already flagged it. Auto-hides at AUTO_HIDE_FLAGS. */
export async function flagReport(reportId: string, userId: string, reason: string, note?: string) {
  const inserted = await db!.insert(schema.reportFlags).values({ reportId, userId, reason, note: note || null }).onConflictDoNothing().returning({ id: schema.reportFlags.id });
  if (!inserted.length) return false;
  const [c] = await db!.select({ n: count() }).from(schema.reportFlags).where(eq(schema.reportFlags.reportId, reportId));
  if ((c?.n ?? 0) >= AUTO_HIDE_FLAGS) await db!.update(schema.tripReports).set({ hidden: true }).where(eq(schema.tripReports.id, reportId));
  return true;
}

export type ModerationFilter = "flagged" | "hidden" | "recent";

/** Reports for Admin → Reports, with their flags. */
export async function listForModeration(filter: ModerationFilter, limit = 100) {
  const flagCounts = db!
    .select({ reportId: schema.reportFlags.reportId, n: count().as("n") })
    .from(schema.reportFlags)
    .groupBy(schema.reportFlags.reportId)
    .as("fc");
  const base = db!
    .select({ report: schema.tripReports, flags: sql<number>`coalesce(${flagCounts.n}, 0)`.mapWith(Number), email: schema.user.email })
    .from(schema.tripReports)
    .leftJoin(flagCounts, eq(flagCounts.reportId, schema.tripReports.id))
    .leftJoin(schema.user, eq(schema.user.id, schema.tripReports.userId));
  const rows =
    filter === "flagged"
      ? await base.where(sql`${flagCounts.n} > 0`).orderBy(desc(flagCounts.n), desc(schema.tripReports.createdAt)).limit(limit)
      : filter === "hidden"
        ? await base.where(eq(schema.tripReports.hidden, true)).orderBy(desc(schema.tripReports.createdAt)).limit(limit)
        : await base.orderBy(desc(schema.tripReports.createdAt)).limit(limit);
  const ids = rows.map((r) => r.report.id);
  const flags = ids.length ? await db!.select().from(schema.reportFlags).where(inArray(schema.reportFlags.reportId, ids)).orderBy(desc(schema.reportFlags.createdAt)) : [];
  return rows.map((r) => ({ ...r, flagList: flags.filter((f) => f.reportId === r.report.id) }));
}

export async function flaggedCount() {
  const [r] = await db!.select({ n: sql<number>`count(distinct ${schema.reportFlags.reportId})`.mapWith(Number) }).from(schema.reportFlags)
    .innerJoin(schema.tripReports, eq(schema.tripReports.id, schema.reportFlags.reportId));
  return r?.n ?? 0;
}

async function audit(actor: SessionUser, action: string, targetUserId: string | null, details: Record<string, unknown>) {
  await db!.insert(schema.auditLog).values({ actorId: actor.id, actorEmail: actor.email, action, targetUserId, details });
}

/** Admin actions on one report. */
export async function moderateReport(actor: SessionUser, reportId: string, action: "hide" | "show" | "clear-flags" | "delete") {
  const [r] = await db!.select().from(schema.tripReports).where(eq(schema.tripReports.id, reportId)).limit(1);
  if (!r) throw new Error("Report not found");
  const details = { reportId, parkCode: r.parkCode, trailId: r.trailId, author: r.authorName, excerpt: r.body.slice(0, 140) };
  if (action === "hide") await db!.update(schema.tripReports).set({ hidden: true }).where(eq(schema.tripReports.id, reportId));
  if (action === "show") {
    await db!.update(schema.tripReports).set({ hidden: false }).where(eq(schema.tripReports.id, reportId));
    await db!.delete(schema.reportFlags).where(eq(schema.reportFlags.reportId, reportId)); // reviewed: stops it auto-hiding again
  }
  if (action === "clear-flags") await db!.delete(schema.reportFlags).where(eq(schema.reportFlags.reportId, reportId));
  if (action === "delete") await db!.delete(schema.tripReports).where(eq(schema.tripReports.id, reportId));
  await audit(actor, `report.${action}`, r.userId, details);
  return r;
}
