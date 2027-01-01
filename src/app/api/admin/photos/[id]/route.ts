import { NextResponse } from "next/server";
import { requireAdminRoute } from "@/lib/admin";
import { moderatePhoto } from "@/lib/photos";
import { back } from "../../_redirect";

/** POST /api/admin/photos/:id (form) – hide, show again, or delete (with confirm). */
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const admin = await requireAdminRoute(req);
  if (admin instanceof NextResponse) return admin;
  const { id } = await params;
  const f = await req.formData();
  const action = String(f.get("action"));
  const returnTo = String(f.get("returnTo") || "/admin/photos");
  if (action !== "hide" && action !== "show" && action !== "delete") return back(req, returnTo, { error: "Unknown action" });
  if (action === "delete" && !f.get("confirm")) return back(req, returnTo, { error: "Tick the box to confirm the delete." });
  try {
    await moderatePhoto(admin, id, action);
    return back(req, returnTo, { notice: `photo-${action}` });
  } catch (e) {
    return back(req, returnTo, { error: (e as Error).message });
  }
}
