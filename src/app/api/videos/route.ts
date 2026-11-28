import { NextResponse } from "next/server";
import { requireAdminRoute } from "@/lib/admin";
import { createVideo, parseVideoForm } from "@/lib/videos-admin";
import { back } from "../_redirect";

/** POST /api/admin/videos (the Add video form) → saves it and returns to the list. */
export async function POST(req: Request) {
  const admin = await requireAdminRoute(req);
  if (admin instanceof NextResponse) return admin;
  const f = await req.formData().catch(() => null);
  if (!f) return back(req, "/admin/videos/new", { error: "Invalid request" });
  const parsed = parseVideoForm(f);
  const retry = `/admin/videos/new?park=${encodeURIComponent(String(f.get("parkCode") ?? ""))}`;
  if (!parsed.ok) return back(req, retry, { error: parsed.error });
  try {
    const row = await createVideo(parsed.data, admin);
    return back(req, `/admin/videos?park=${row.parkCode}`, { notice: "video-saved" });
  } catch (e) {
    return back(req, retry, { error: (e as Error).message });
  }
}
