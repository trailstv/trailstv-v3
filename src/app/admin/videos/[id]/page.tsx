import Link from "next/link";
import { notFound } from "next/navigation";
import { getActivities } from "@/lib/content";
import { getAdminVideo, placeName, placeOptions } from "@/lib/videos-admin";
import { Notice } from "../../Notice";
import { VideoForm } from "../VideoForm";

export default async function EditVideo({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ error?: string }> }) {
  const [{ id }, { error }] = await Promise.all([params, searchParams]);
  const v = await getAdminVideo(id);
  if (!v) notFound();
  return (
    <>
      <p className="small"><Link href={`/admin/videos?park=${v.parkCode}`}>← {placeName(v.parkCode)} videos</Link></p>
      <h1>Edit Video</h1>
      <p className="small muted">Last changed {v.updatedAt.toLocaleString("en-US", { dateStyle: "medium", timeStyle: "short", timeZone: "America/Los_Angeles" })}{v.updatedBy ? ` by ${v.updatedBy}` : ""} · id <code>{v.id}</code></p>
      <Notice error={error} />
      <VideoForm
        action={`/api/admin/videos/${v.id}`}
        submitLabel="Save changes"
        places={placeOptions()}
        activities={getActivities().map(({ slug, name }) => ({ slug, name }))}
        values={{
          parkCode: v.parkCode, title: v.title, url: v.url, activity: v.activity ?? "", access: v.access, duration: v.duration ?? "",
          description: v.description ?? "", poster: v.poster ?? "", trailId: v.trailId ?? "", publishedAt: v.publishedAt ?? "", order: v.order, live: v.live,
        }}
      />
      <form action={`/api/admin/videos/${v.id}`} method="post" className="card danger-zone">
        <input type="hidden" name="action" value="delete" />
        <b>Delete this video</b>
        <p className="small muted" style={{ margin: ".25rem 0 .6rem" }}>Removes it from TrailsTV. The video stays on YouTube or Vimeo. To hide it for now instead, untick &ldquo;Show on the site&rdquo; above.</p>
        <label className="check"><input type="checkbox" name="confirm" required /> Yes, delete this video</label>
        <button type="submit" className="btn-danger">Delete</button>
      </form>
    </>
  );
}
