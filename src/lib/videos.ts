import "server-only";
import fs from "node:fs";
import path from "node:path";
import { cache } from "react";
import { z } from "zod";
import { eq } from "drizzle-orm";
import { db, schema } from "./db";

/**
 * Videos come from two places, merged:
 *   1. Admin → Videos (saved in Neon, table "videos"), the everyday way to add them
 *   2. Flat files content/videos/<parkCode>.json, validated at build time
 * Each entry is a YouTube or Vimeo link plus where it appears (slot) and who can watch (access).
 * parkCode "home" is the homepage video.
 */

const VideoEntry = z.object({
  /** Unique across the whole site, e.g. "zion-angels-landing-flyover" */
  id: z.string().regex(/^[a-z0-9-]+$/, "id must be lowercase letters, numbers and dashes"),
  title: z.string().min(1).max(140),
  /** Paste any YouTube or Vimeo URL (watch, share, shorts, embed, unlisted Vimeo with hash). */
  url: z.string().url(),
  /** Where on the page it appears, e.g. "hero", "overview", "trails". Slots are added to pages as we place them. */
  slot: z.string().regex(/^[a-z0-9-]+$/).default("overview"),
  access: z.enum(["free", "plus"]).default("free"),
  description: z.string().max(2000).optional(),
  /** e.g. "4:32", shown on the poster */
  duration: z.string().max(10).optional(),
  /** Optional custom poster image URL. Recommended for members-only videos (see below). */
  poster: z.string().url().optional(),
  /** Optional: tie a video to a trail or activity so it can appear on those pages too. */
  trailId: z.string().optional(),
  activity: z.string().optional(),
  /** ISO date, used for sorting and SEO */
  publishedAt: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  order: z.number().int().default(0),
});
export type VideoEntry = z.infer<typeof VideoEntry>;

import { parseVideoUrl, embedUrl, type ParsedSource } from "./video-url";
export { parseVideoUrl, embedUrl, type ParsedSource };

export type Video = VideoEntry & { parkCode: string; source: ParsedSource; origin: "admin" | "file"; file?: string };

const DIR = path.join(process.cwd(), "content", "videos");

/** Videos from content/videos/*.json (read once per server). */
const fileVideos = cache((): Video[] => {
  if (!fs.existsSync(DIR)) return [];
  const out: Video[] = [];
  const seen = new Set<string>();
  for (const file of fs.readdirSync(DIR).filter((f) => f.endsWith(".json") && !f.startsWith("_"))) {
    const parkCode = file.replace(/\.json$/, "");
    const parsed = z.array(VideoEntry).safeParse(JSON.parse(fs.readFileSync(path.join(DIR, file), "utf8")));
    if (!parsed.success) throw new Error(`content/videos/${file}: ${parsed.error.issues.map((i) => `[${i.path.join(".")}] ${i.message}`).join("; ")}`);
    for (const v of parsed.data) {
      const source = parseVideoUrl(v.url);
      if (!source) throw new Error(`content/videos/${file}: "${v.id}" has a URL that isn't a recognised YouTube or Vimeo link: ${v.url}`);
      if (seen.has(v.id)) throw new Error(`content/videos/${file}: duplicate video id "${v.id}"`);
      seen.add(v.id);
      out.push({ ...v, parkCode, source, origin: "file", file: `content/videos/${file}` });
    }
  }
  return out;
});

export type AdminVideoRow = typeof schema.videos.$inferSelect;

/** Turn a database row into a Video (null if its link isn't a usable YouTube/Vimeo URL). */
export function rowToVideo(r: AdminVideoRow): Video | null {
  const source = parseVideoUrl(r.url);
  if (!source) return null;
  return {
    id: r.id, title: r.title, url: r.url, slot: r.slot, access: r.access, parkCode: r.parkCode, source, origin: "admin",
    description: r.description ?? undefined, duration: r.duration ?? undefined, poster: r.poster ?? undefined,
    trailId: r.trailId ?? undefined, activity: r.activity ?? undefined, publishedAt: r.publishedAt ?? undefined, order: r.order,
  };
}

/** Live videos saved in Admin. If the database is unavailable, the site carries on with file videos only. */
async function adminVideos(): Promise<Video[]> {
  if (!db) return [];
  try {
    const rows = await db.select().from(schema.videos).where(eq(schema.videos.live, true));
    return rows.map(rowToVideo).filter((v): v is Video => Boolean(v));
  } catch (e) {
    console.error("videos: couldn't read the videos table", (e as Error).message);
    return [];
  }
}

/** Every video on the site. Admin videos win over a file video with the same id. Cached per request. */
export const getAllVideos = cache(async (): Promise<Video[]> => {
  const admin = await adminVideos();
  const ids = new Set(admin.map((v) => v.id));
  const all = [...admin, ...fileVideos().filter((v) => !ids.has(v.id))];
  return all.sort((a, b) => a.order - b.order || (b.publishedAt ?? "").localeCompare(a.publishedAt ?? ""));
});

/** File videos only, for the Admin list (shown read-only). */
export const getFileVideos = () => fileVideos();

export const getVideo = async (id: string) => (await getAllVideos()).find((v) => v.id === id);

export async function getVideos(filter: { parkCode?: string; slot?: string; trailId?: string; activity?: string }) {
  return (await getAllVideos()).filter(
    (v) =>
      (!filter.parkCode || v.parkCode === filter.parkCode) &&
      (!filter.slot || v.slot === filter.slot) &&
      (!filter.trailId || v.trailId === filter.trailId) &&
      (!filter.activity || v.activity === filter.activity),
  );
}

/**
 * The park's one large "featured" video, optionally for an activity.
 * Lookup order: featured video for that activity → the park's general featured
 * video (no activity) → null.
 */
export async function pickFeatured(parkCode: string, activity?: string): Promise<Video | null> {
  const featured = await getVideos({ parkCode, slot: "featured" });
  return (activity && featured.find((v) => v.activity === activity)) || featured.find((v) => !v.activity) || null;
}

/**
 * What the browser is allowed to see. Members-only videos never ship their
 * YouTube/Vimeo id; the player asks /api/videos/:id/play, which checks TrailsTV+.
 */
export interface PublicVideo {
  id: string; title: string; description?: string; duration?: string; access: "free" | "plus";
  provider: "youtube" | "vimeo"; poster: string | null; embedUrl: string | null;
}

export async function toPublic(v: Video): Promise<PublicVideo> {
  const free = v.access === "free";
  let poster = v.poster ?? null;
  if (!poster && free) poster = await defaultPoster(v.source);
  return {
    id: v.id, title: v.title, description: v.description, duration: v.duration, access: v.access, provider: v.source.provider,
    poster, embedUrl: free ? embedUrl(v.source) : null,
  };
}

async function defaultPoster(s: ParsedSource): Promise<string | null> {
  if (s.provider === "youtube") return `https://i.ytimg.com/vi/${s.videoId}/hqdefault.jpg`;
  // Vimeo thumbnails come from oEmbed (cached for a day; works for unlisted links with the hash).
  try {
    const url = `https://vimeo.com/${s.videoId}${s.hash ? "/" + s.hash : ""}`;
    const r = await fetch(`https://vimeo.com/api/oembed.json?width=1280&url=${encodeURIComponent(url)}`, { next: { revalidate: 86400 }, signal: AbortSignal.timeout(4000) });
    return r.ok ? ((await r.json()) as { thumbnail_url?: string }).thumbnail_url ?? null : null;
  } catch {
    return null;
  }
}

/** Featured videos for a park, general + per activity, safe to send to the browser. */
export async function featuredVideoSet(parkCode: string, activities: string[]) {
  const general = await pickFeatured(parkCode);
  const byActivity: Record<string, PublicVideo> = {};
  for (const v of await getVideos({ parkCode, slot: "featured" })) {
    // First (lowest order) video per activity wins, same as the general video.
    if (v.activity && activities.includes(v.activity) && !byActivity[v.activity]) byActivity[v.activity] = await toPublic(v);
  }
  return { general: general ? await toPublic(general) : null, byActivity };
}

/** A trail's video: one tagged with its trailId (featured slot preferred). */
export async function trailVideoSet(trailId: string) {
  const vids = await getVideos({ trailId });
  const v = vids.find((x) => x.slot === "featured") ?? vids[0];
  return { general: v ? await toPublic(v) : null, byActivity: {} as Record<string, PublicVideo> };
}
