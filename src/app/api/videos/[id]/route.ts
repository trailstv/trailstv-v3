import { NextResponse } from "next/server";
import { requireAdminRoute } from "@/lib/admin";
import { deleteVideo, parseVideoForm, updateVideo } from "@/lib/videos-admin";
import { back } from "../../_redirect";

/** POST /api/admin/videos/:id — save changes, or delete when the form sends action=delete. */
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const admin = await requireAdminRoute(req);
  if (admin instanceof NextResponse) return admin;
  const id = (await params).id;
  if (!/^[a-z0-9-]{1,80}$/.test(id)) return back(req, "/admin/videos", { error: "Invalid video" });
  const f = await req.formData().catch(() => null);
  if (!f) return back(req, `/admin/videos/${id}`, { error: "Invalid request" });

  if (f.get("action") === "delete") {
    if (f.get("confirm") !== "on") return back(req, `/admin/videos/${id}`, { error: "Tick “Yes, delete this video” to confirm." });
    try {
      await deleteVideo(id, admin);
      return back(req, "/admin/videos", { notice: "video-deleted" });
    } catch (e) {
      return back(req, `/admin/videos/${id}`, { error: (e as Error).message });
    }
  }

  const parsed = parseVideoForm(f);
  if (!parsed.ok) return back(req, `/admin/videos/${id}`, { error: parsed.error });
  try {
    await updateVideo(id, parsed.data, admin);
    return back(req, `/admin/videos?park=${parsed.data.parkCode}`, { notice: "video-saved" });
  } catch (e) {
    return back(req, `/admin/videos/${id}`, { error: (e as Error).message });
  }
}
