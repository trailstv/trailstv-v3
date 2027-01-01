import { NextResponse } from "next/server";
import { handleUpload, type HandleUploadBody } from "@vercel/blob/client";
import { currentAdmin } from "@/lib/admin";

/**
 * POST /api/admin/photos/upload – hands the admin's browser a one-time token so the photo uploads
 * straight to Vercel Blob (so photos aren't limited by the 4.5 MB request size of a server function).
 */
export async function POST(req: Request) {
  const body = (await req.json()) as HandleUploadBody;
  try {
    const result = await handleUpload({
      body,
      request: req,
      onBeforeGenerateToken: async () => {
        if (!(await currentAdmin())) throw new Error("Admins only");
        return { allowedContentTypes: ["image/jpeg", "image/png", "image/webp"], maximumSizeInBytes: 10 * 1024 * 1024, addRandomSuffix: true };
      },
      onUploadCompleted: async () => {}, // the details are saved by POST /api/admin/photos
    });
    return NextResponse.json(result);
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 400 });
  }
}
