import { NextResponse } from "next/server";
import { z } from "zod";
import { eq } from "drizzle-orm";
import { db, schema } from "@/lib/db";
import { getUser } from "@/lib/auth";
import { flagReport } from "@/lib/reports-moderation";

const Flag = z.object({ reason: z.enum(schema.REPORT_FLAG_REASONS), note: z.string().trim().max(500).optional() });

/** POST /api/reports/:id/flag – a signed-in member reports a trip report to the admins. */
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!db) return NextResponse.json({ error: "DATABASE_URL not configured" }, { status: 503 });
  const user = await getUser();
  if (!user) return NextResponse.json({ error: "Sign in to report this" }, { status: 401 });
  const { id } = await params;
  if (!z.string().uuid().safeParse(id).success) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const parsed = Flag.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Choose a reason" }, { status: 400 });
  const [r] = await db.select({ id: schema.tripReports.id, userId: schema.tripReports.userId }).from(schema.tripReports).where(eq(schema.tripReports.id, id)).limit(1);
  if (!r) return NextResponse.json({ error: "Not found" }, { status: 404 });
  if (r.userId === user.id) return NextResponse.json({ error: "That's your own report. You can ask us to remove it at trailstv@gmail.com." }, { status: 400 });
  const added = await flagReport(id, user.id, parsed.data.reason, parsed.data.note);
  return NextResponse.json({ ok: true, already: !added });
}
