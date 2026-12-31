import { NextResponse } from "next/server";
import { requireAdminRoute } from "@/lib/admin";
import { createVideo, parseVideoForm } from "@/lib/videos-admin";
import { back } from "../_redirect";

/** POST /api/admin/videos (form) – add a video. */
export async function POST(req: Request) {
  const admin = await requireAdminRoute(req);
  if (admin instanceof NextResponse) return admin;
  const parsed = parseVideoForm(await req.formData());
  if (!parsed.ok) return back(req, "/admin/videos/new", { error: parsed.error });
  try {
    await createVideo(parsed.data, admin);
    return back(req, `/admin/videos?park=${encodeURIComponent(parsed.data.parkCode)}`, { notice: "video-saved" });
  } catch (e) {
    return back(req, "/admin/videos/new", { error: (e as Error).message });
  }
}
