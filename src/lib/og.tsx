import { ImageResponse } from "next/og";
import fs from "node:fs/promises";
import path from "node:path";

/** Share-image size for Facebook, iMessage, Slack, X and LinkedIn previews. */
export const OG_SIZE = { width: 1200, height: 630 };

/** A hero photo as something the image renderer can draw: local files are read from /public, others fetched. */
async function photo(src?: string | null): Promise<string | null> {
  if (!src) return null;
  try {
    if (src.startsWith("/")) {
      const buf = await fs.readFile(path.join(process.cwd(), "public", src));
      const ext = path.extname(src).slice(1).toLowerCase();
      return `data:image/${ext === "jpg" ? "jpeg" : ext};base64,${buf.toString("base64")}`;
    }
    const r = await fetch(src, { signal: AbortSignal.timeout(8000) });
    if (!r.ok) return null;
    const type = r.headers.get("content-type") ?? "image/jpeg";
    if (!type.startsWith("image/") || type.includes("webp")) return null; // the renderer can't draw WebP
    return `data:${type};base64,${Buffer.from(await r.arrayBuffer()).toString("base64")}`;
  } catch {
    return null;
  }
}

/** The TrailsTV share card: the photo, darkened at the bottom, with the page's name and the brand. */
export async function shareImage({ title, eyebrow, detail, src }: { title: string; eyebrow?: string; detail?: string; src?: string | null }) {
  const bg = await photo(src);
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", position: "relative", background: "linear-gradient(135deg, #3a6a8c 0%, #1e3a52 55%, #12263a 100%)", fontFamily: "Georgia, serif" }}>
        {bg && <img src={bg} alt="" width={1200} height={630} style={{ position: "absolute", top: 0, left: 0, width: 1200, height: 630, objectFit: "cover" }} />}
        <div style={{ position: "absolute", top: 0, left: 0, width: 1200, height: 630, display: "flex", backgroundImage: "linear-gradient(to bottom, rgba(18,38,58,0) 25%, rgba(18,38,58,0.55) 55%, rgba(18,38,58,0.95) 100%)" }} />
        <div style={{ position: "absolute", top: 44, left: 56, display: "flex", fontSize: 40, fontWeight: 700, color: "#fff", textShadow: "0 2px 10px rgba(0,0,0,0.5)" }}>
          Trails<span style={{ color: "#c27a3a" }}>TV</span>
        </div>
        <div style={{ position: "absolute", left: 56, right: 56, bottom: 52, display: "flex", flexDirection: "column", color: "#fff", textShadow: "0 2px 12px rgba(0,0,0,0.45)" }}>
          {eyebrow && <div style={{ fontSize: 26, letterSpacing: 3, textTransform: "uppercase", color: "#f0c9a3", fontFamily: "sans-serif", fontWeight: 700 }}>{eyebrow}</div>}
          <div style={{ fontSize: title.length > 38 ? 58 : 72, fontWeight: 700, lineHeight: 1.05, marginTop: 8 }}>{title}</div>
          {detail && <div style={{ fontSize: 28, marginTop: 14, color: "#d7e2ec", fontFamily: "sans-serif" }}>{detail}</div>}
        </div>
      </div>
    ),
    OG_SIZE,
  );
}
