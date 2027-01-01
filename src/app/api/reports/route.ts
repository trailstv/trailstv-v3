import { NextResponse } from "next/server";
import { z } from "zod";
import { emailEnabled } from "@/lib/email";
import { and, desc, eq } from "drizzle-orm";
import { db, schema } from "@/lib/db";
import { getPark, getActivity, getTrail } from "@/lib/content";
import { getUser } from "@/lib/auth";
import { REPORTS_PER_DAY, reportsInLastDay } from "@/lib/reports-moderation";

const NewReport = z.object({
  parkCode: z.string().min(4).max(4),
  trailId: z.string().max(100).optional(),
  activity: z.string().max(40),
  rating: z.number().int().min(1).max(5),
  tripDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  conditionTags: z.array(z.string().max(30)).max(10).default([]),
  body: z.string().trim().min(10).max(5000),
});

/** GET /api/reports?park=zion&trail=zion-angels-landing */
export async function GET(req: Request) {
  if (!db) return NextResponse.json({ data: [], note: "DATABASE_URL not configured" });
  const sp = new URL(req.url).searchParams;
  const park = sp.get("park");
  const trail = sp.get("trail");
  const where = and(
    eq(schema.tripReports.hidden, false),
    park ? eq(schema.tripReports.parkCode, park) : undefined,
    trail ? eq(schema.tripReports.trailId, trail) : undefined,
  );
  const rows = await db.select().from(schema.tripReports).where(where).orderBy(desc(schema.tripReports.createdAt)).limit(50);
  // Never hand out members' account ids.
  const data = rows.map(({ userId: _u, hidden: _h, ...r }) => r);
  return NextResponse.json({ data });
}

/** POST /api/reports – create a trip report (signed-in users only). */
export async function POST(req: Request) {
  if (!db) return NextResponse.json({ error: "DATABASE_URL not configured" }, { status: 503 });
  const user = await getUser();
  if (!user) return NextResponse.json({ error: "Sign in to post a report" }, { status: 401 });
  // Once email is switched on, only confirmed addresses can post (keeps throwaway spam accounts out).
  if (emailEnabled() && user.emailVerified === false) {
    return NextResponse.json({ error: "Confirm your email to post a report. The link is in your inbox, or resend it from My Parks." }, { status: 403 });
  }
  if (user.role !== "admin" && (await reportsInLastDay(user.id)) >= REPORTS_PER_DAY) {
    return NextResponse.json({ error: `You can post up to ${REPORTS_PER_DAY} reports a day. Please try again tomorrow.` }, { status: 429 });
  }
  const parsed = NewReport.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  const r = parsed.data;
  if (!getPark(r.parkCode) || !getActivity(r.activity) || (r.trailId && !getTrail(r.trailId))) {
    return NextResponse.json({ error: "Unknown park, activity or trail" }, { status: 400 });
  }
  const [row] = await db.insert(schema.tripReports).values({ ...r, userId: user.id, authorName: user.name }).returning();
  const { userId: _u, ...pub } = row;
  return NextResponse.json({ data: pub }, { status: 201 });
}
