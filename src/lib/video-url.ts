/** YouTube / Vimeo link parsing. No server-only imports, so the Admin form preview can use it too. */

export interface ParsedSource {
  provider: "youtube" | "vimeo";
  videoId: string;
  /** Vimeo unlisted hash */
  hash?: string;
  start?: number;
}

/** Recognises every common YouTube / Vimeo URL shape. */
export function parseVideoUrl(raw: string): ParsedSource | null {
  let u: URL;
  try { u = new URL(raw); } catch { return null; }
  const host = u.hostname.replace(/^www\.|^m\./, "");
  const t = u.searchParams.get("t") ?? u.searchParams.get("start");
  const start = t ? parseTime(t) : undefined;

  if (host === "youtu.be") return ytId(u.pathname.slice(1), start);
  if (host === "youtube.com" || host === "youtube-nocookie.com" || host === "music.youtube.com") {
    if (u.searchParams.get("v")) return ytId(u.searchParams.get("v")!, start);
    const m = u.pathname.match(/^\/(?:embed|shorts|live|v)\/([^/?#]+)/);
    return m ? ytId(m[1], start) : null;
  }
  if (host === "vimeo.com" || host === "player.vimeo.com") {
    const m = u.pathname.match(/(?:\/video)?\/(\d+)(?:\/([0-9a-f]+))?/);
    if (!m) return null;
    return { provider: "vimeo", videoId: m[1], hash: m[2] ?? u.searchParams.get("h") ?? undefined, start };
  }
  return null;
}

function ytId(id: string, start?: number): ParsedSource | null {
  return /^[\w-]{11}$/.test(id) ? { provider: "youtube", videoId: id, start } : null;
}

function parseTime(t: string): number | undefined {
  if (/^\d+$/.test(t)) return Number(t);
  const m = t.match(/^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s)?$/);
  return m ? Number(m[1] ?? 0) * 3600 + Number(m[2] ?? 0) * 60 + Number(m[3] ?? 0) : undefined;
}

/** The iframe URL. Privacy-friendly hosts; autoplay because it loads on click. */
export function embedUrl(s: ParsedSource) {
  if (s.provider === "youtube") {
    const q = new URLSearchParams({ autoplay: "1", rel: "0", modestbranding: "1", playsinline: "1" });
    if (s.start) q.set("start", String(s.start));
    return `https://www.youtube-nocookie.com/embed/${s.videoId}?${q}`;
  }
  const q = new URLSearchParams({ autoplay: "1", dnt: "1", title: "0", byline: "0", portrait: "0" });
  if (s.hash) q.set("h", s.hash);
  return `https://player.vimeo.com/video/${s.videoId}?${q}${s.start ? `#t=${s.start}s` : ""}`;
}

