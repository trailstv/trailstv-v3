import { NextResponse } from "next/server";
import { requireAdminRoute } from "@/lib/admin";
import { moderateReport } from "@/lib/reports-moderation";
import { back } from "../../_redirect";

const ACTIONS = ["hide", "show", "clear-flags", "delete"] as const;

/** POST /api/admin/reports/:id (form) – hide, show again, clear flags, or delete (with confirm). */
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const admin = await requireAdminRoute(req);
  if (admin instanceof NextResponse) return admin;
  const { id } = await params;
  const f = await req.formData();
  const action = String(f.get("action")) as (typeof ACTIONS)[number];
  const returnTo = String(f.get("returnTo") || "/admin/reports");
  if (!ACTIONS.includes(action)) return back(req, returnTo, { error: "Unknown action" });
  if (action === "delete" && !f.get("confirm")) return back(req, returnTo, { error: "Tick the box to confirm the delete." });
  try {
    await moderateReport(admin, id, action);
    return back(req, returnTo, { notice: `report-${action}` });
  } catch (e) {
    return back(req, returnTo, { error: (e as Error).message });
  }
}
