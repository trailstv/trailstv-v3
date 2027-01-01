import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAdminRoute } from "@/lib/admin";
import { getActivity, getPark } from "@/lib/content";
import { createPhoto } from "@/lib/photos";

const NewPhoto = z.object({
  url: z.string().url().refine((u) => new URL(u).hostname.endsWith(".public.blob.vercel-storage.com"), "Upload the photo first"),
  pathname: z.string().min(1).max(300),
  parkCode: z.string().length(4),
  activity: z.string().max(40).nullable(),
  caption: z.string().trim().min(2).max(140),
  alt: z.string().trim().min(5).max(200),
  credit: z.string().trim().min(2).max(100),
});

/** POST /api/admin/photos (JSON) – save an uploaded photo's details. */
export async function POST(req: Request) {
  const admin = await requireAdminRoute(req);
  if (admin instanceof NextResponse) return admin;
  const parsed = NewPhoto.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Check the form" }, { status: 400 });
  const p = parsed.data;
  if (!getPark(p.parkCode)) return NextResponse.json({ error: "Choose a park" }, { status: 400 });
  if (p.activity && !getActivity(p.activity)) return NextResponse.json({ error: "Unknown activity" }, { status: 400 });
  const row = await createPhoto(admin, p);
  return NextResponse.json({ data: row }, { status: 201 });
}
