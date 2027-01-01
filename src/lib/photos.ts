import "server-only";
import { and, asc, desc, eq } from "drizzle-orm";
import { del } from "@vercel/blob";
import { db, schema } from "@/lib/db";
import { getActivities } from "@/lib/content";
import { getNpsActivityPhotos, type ActivityPhoto } from "@/lib/sources/nps";
import type { SessionUser } from "@/lib/auth";

export type { ActivityPhoto };
export const PHOTOS_PER_ACTIVITY = 8;
export const blobEnabled = () => Boolean(process.env.BLOB_READ_WRITE_TOKEN);

/** Photos for a park page: your uploads first, then NPS photos, at most PHOTOS_PER_ACTIVITY per activity. */
export async function getParkPhotos(parkCode: string): Promise<ActivityPhoto[]> {
  const mine: ActivityPhoto[] = db
    ? (await db.select().from(schema.photos).where(and(eq(schema.photos.parkCode, parkCode), eq(schema.photos.hidden, false))).orderBy(asc(schema.photos.sort), desc(schema.photos.createdAt)).catch(() => []))
        .map((p) => ({ id: p.id, src: p.url, alt: p.alt, caption: p.caption, credit: p.credit, activities: p.activity ? [p.activity] : [], source: "trailstv" as const }))
    : [];
  const nps = await getNpsActivityPhotos(parkCode, getActivities()).catch(() => []);
  const perActivity = new Map<string, number>();
  const out: ActivityPhoto[] = [];
  for (const p of [...mine, ...nps]) {
    const keys = p.activities.length ? p.activities : ["*"];
    if (keys.every((k) => (perActivity.get(k) ?? 0) >= PHOTOS_PER_ACTIVITY)) continue;
    keys.forEach((k) => perActivity.set(k, (perActivity.get(k) ?? 0) + 1));
    out.push(p);
  }
  return out;
}

async function audit(actor: SessionUser, action: string, details: Record<string, unknown>) {
  await db!.insert(schema.auditLog).values({ actorId: actor.id, actorEmail: actor.email, action, targetUserId: null, details });
}

export async function listPhotos(parkCode?: string) {
  return db!.select().from(schema.photos).where(parkCode ? eq(schema.photos.parkCode, parkCode) : undefined).orderBy(desc(schema.photos.createdAt)).limit(300);
}

export async function createPhoto(actor: SessionUser, p: { url: string; pathname: string; parkCode: string; activity: string | null; caption: string; alt: string; credit: string }) {
  const [row] = await db!.insert(schema.photos).values({ ...p, createdBy: actor.id }).returning();
  await audit(actor, "photo.create", { photoId: row.id, parkCode: p.parkCode, activity: p.activity, caption: p.caption });
  return row;
}

export async function moderatePhoto(actor: SessionUser, id: string, action: "hide" | "show" | "delete") {
  const [row] = await db!.select().from(schema.photos).where(eq(schema.photos.id, id)).limit(1);
  if (!row) throw new Error("Photo not found");
  if (action === "delete") {
    await db!.delete(schema.photos).where(eq(schema.photos.id, id));
    await del(row.url).catch((e) => console.error("[photos] blob delete failed", e));
  } else {
    await db!.update(schema.photos).set({ hidden: action === "hide" }).where(eq(schema.photos.id, id));
  }
  await audit(actor, `photo.${action}`, { photoId: id, parkCode: row.parkCode, caption: row.caption });
  return row;
}
