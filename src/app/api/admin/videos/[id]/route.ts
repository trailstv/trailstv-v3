import { NextResponse } from "next/server";
import { requireAdminRoute } from "@/lib/admin";
import { deleteVideo, getAdminVideo, parseVideoForm, updateVideo } from "@/lib/videos-admin";
import { back } from "../../_redirect";

/** POST /api/admin/videos/:id (form) – save changes, or delete with action=delete + confirm. */
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const admin = await requireAdminRoute(req);
  if (admin instanceof NextResponse) return admin;
  const { id } = await params;
  const f = await req.formData();
  const edit = `/admin/videos/${encodeURIComponent(id)}`;

  if (f.get("action") === "delete") {
    if (!f.get("confirm")) return back(req, edit, { error: "Tick the box to confirm the delete." });
    const before = await getAdminVideo(id);
    try {
      await deleteVideo(id, admin);
      return back(req, before ? `/admin/videos?park=${encodeURIComponent(before.parkCode)}` : "/admin/videos", { notice: "video-deleted" });
    } catch (e) {
      return back(req, edit, { error: (e as Error).message });
    }
  }

  const parsed = parseVideoForm(f);
  if (!parsed.ok) return back(req, edit, { error: parsed.error });
  try {
    await updateVideo(id, parsed.data, admin);
    return back(req, `/admin/videos?park=${encodeURIComponent(parsed.data.parkCode)}`, { notice: "video-saved" });
  } catch (e) {
    return back(req, edit, { error: (e as Error).message });
  }
}
