import "server-only";
import { asc, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db, schema } from "./db";
import { getActivities, getPark, getParks } from "./content";
import { getFileVideos, rowToVideo, type AdminVideoRow } from "./videos";
import { parseVideoUrl } from "./video-url";

/** "home" = the homepage video; everything else is a park code. */
export const HOME = "home";

export const placeName = (code: string) => (code === HOME ? "Homepage" : getPark(code)?.name ?? code);

/** Parks for the form's dropdown, A–Z, with the homepage first. */
export function placeOptions() {
  return [{ code: HOME, name: "Homepage (your intro)" }, ...getParks().map((p) => ({ code: p.code, name: p.name })).sort((a, b) => a.name.localeCompare(b.name))];
}

const blankToUndef = (v: unknown) => (typeof v === "string" && v.trim() === "" ? undefined : typeof v === "string" ? v.trim() : v);

/** What the Admin form sends. Checked here, so a bad link or park never reaches the site. */
export const VideoForm = z.object({
  parkCode: z.string().refine((c) => c === HOME || Boolean(getPark(c)), "Pick a park"),
  title: z.string().trim().min(1, "Add a title").max(140, "Keep the title under 140 characters"),
  url: z.string().trim().refine((u) => Boolean(parseVideoUrl(u)), "Paste a YouTube or Vimeo link"),
  activity: z.preprocess(blankToUndef, z.string().refine((a) => getActivities().some((x) => x.slug === a), "Unknown activity").optional()),
  access: z.enum(["free", "plus"]).default("free"),
  duration: z.preprocess(blankToUndef, z.string().regex(/^(\d{1,2}:)?\d{1,2}:\d{2}$/, "Duration looks like 1:30 or 1:02:30").optional()),
  description: z.preprocess(blankToUndef, z.string().max(2000).optional()),
  poster: z.preprocess(blankToUndef, z.string().url("Poster must be a full https:// link").optional()),
  trailId: z.preprocess(blankToUndef, z.string().max(120).optional()),
  publishedAt: z.preprocess(blankToUndef, z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional()),
  order: z.preprocess((v) => (v === "" || v == null ? 0 : Number(v)), z.number().int().min(-999).max(999)),
  live: z.preprocess((v) => v === "on" || v === "true" || v === true, z.boolean()),
});
export type VideoFormInput = z.infer<typeof VideoForm>;

export function parseVideoForm(f: FormData): { ok: true; data: VideoFormInput } | { ok: false; error: string } {
  const r = VideoForm.safeParse(Object.fromEntries(f.entries()));
  return r.success ? { ok: true, data: r.data } : { ok: false, error: r.error.issues[0]?.message ?? "Check the form" };
}

export async function listAdminVideos(): Promise<AdminVideoRow[]> {
  if (!db) return [];
  return db.select().from(schema.videos).orderBy(asc(schema.videos.parkCode), asc(schema.videos.order), asc(schema.videos.createdAt));
}

export async function getAdminVideo(id: string): Promise<AdminVideoRow | null> {
  if (!db) return null;
  const [row] = await db.select().from(schema.videos).where(eq(schema.videos.id, id)).limit(1);
  return row ?? null;
}

const slug = (s: string) => s.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60) || "video";

/** A readable, unique id such as "zion-intro" or "zion-kayaking". */
async function newId(d: VideoFormInput) {
  const base = slug(`${d.parkCode}-${d.activity ?? (d.parkCode === HOME ? "intro" : "intro")}`);
  const taken = new Set([...(await listAdminVideos()).map((v) => v.id), ...getFileVideos().map((v) => v.id)]);
  if (!taken.has(base)) return base;
  for (let n = 2; ; n++) if (!taken.has(`${base}-${n}`)) return `${base}-${n}`;
}

/** Pages that show a park's videos, refreshed right after a change (no redeploy needed). */
function refresh(parkCode: string, trailId?: string | null) {
  if (parkCode === HOME) revalidatePath("/");
  else revalidatePath(`/parks/${parkCode}`);
  if (trailId) revalidatePath(`/trails/${trailId}`);
}

async function audit(actor: { id: string; email: string }, action: string, details: Record<string, unknown>) {
  await db!.insert(schema.auditLog).values({ actorId: actor.id, actorEmail: actor.email, action, targetUserId: null, details });
}

export async function createVideo(d: VideoFormInput, actor: { id: string; email: string }) {
  if (!db) throw new Error("Connect the database (DATABASE_URL) to add videos here.");
  const id = await newId(d);
  const [row] = await db.insert(schema.videos).values({ id, ...d, updatedBy: actor.email }).returning();
  await audit(actor, "video.create", { videoId: id, park: d.parkCode, title: d.title });
  refresh(d.parkCode, d.trailId);
  return row;
}

export async function updateVideo(id: string, d: VideoFormInput, actor: { id: string; email: string }) {
  if (!db) throw new Error("Database not configured");
  const before = await getAdminVideo(id);
  if (!before) throw new Error("Video not found");
  // Clear optional fields that were emptied in the form.
  const values = {
    ...d, activity: d.activity ?? null, duration: d.duration ?? null, description: d.description ?? null, poster: d.poster ?? null,
    trailId: d.trailId ?? null, publishedAt: d.publishedAt ?? null, updatedAt: new Date(), updatedBy: actor.email,
  };
  await db.update(schema.videos).set(values).where(eq(schema.videos.id, id));
  await audit(actor, "video.update", { videoId: id, park: d.parkCode, title: d.title, live: d.live });
  refresh(before.parkCode, before.trailId);
  if (before.parkCode !== d.parkCode || before.trailId !== (d.trailId ?? null)) refresh(d.parkCode, d.trailId);
}

export async function deleteVideo(id: string, actor: { id: string; email: string }) {
  if (!db) throw new Error("Database not configured");
  const [row] = await db.delete(schema.videos).where(eq(schema.videos.id, id)).returning();
  if (!row) throw new Error("Video not found");
  await audit(actor, "video.delete", { videoId: id, park: row.parkCode, title: row.title, url: row.url });
  refresh(row.parkCode, row.trailId);
}

/**
 * Which park intro actually plays: the first live, general (no activity) featured video by order.
 * Used by the Admin list to mark "Playing" and to build the coverage checklist.
 */
export async function introCoverage() {
  const rows = (await listAdminVideos()).filter((r) => r.live).map(rowToVideo).filter(Boolean);
  const files = getFileVideos();
  const all = [...rows, ...files.filter((f) => !rows.some((r) => r!.id === f.id))]
    .filter((v) => v!.slot === "featured" && !v!.activity)
    .sort((a, b) => a!.order - b!.order || (b!.publishedAt ?? "").localeCompare(a!.publishedAt ?? ""));
  const playing = new Map<string, string>(); // parkCode → video id
  for (const v of all) if (!playing.has(v!.parkCode)) playing.set(v!.parkCode, v!.id);
  return playing;
}
