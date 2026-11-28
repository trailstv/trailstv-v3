import Link from "next/link";
import { getActivities } from "@/lib/content";
import { placeOptions } from "@/lib/videos-admin";
import { db } from "@/lib/db";
import { Notice } from "../../Notice";
import { VideoForm } from "../VideoForm";

export default async function NewVideo({ searchParams }: { searchParams: Promise<{ park?: string; activity?: string; error?: string }> }) {
  const { park, activity, error } = await searchParams;
  const places = placeOptions();
  return (
    <>
      <p className="small"><Link href="/admin/videos">← All videos</Link></p>
      <h1>Add a Video</h1>
      <p className="muted">Upload the video to YouTube or Vimeo first, then paste its link here. It shows on the site as soon as you save.</p>
      {!db && <div className="notice warn">Connect the database (DATABASE_URL) to add videos here.</div>}
      <Notice error={error} />
      <VideoForm
        action="/api/admin/videos"
        submitLabel="Save video"
        places={places}
        activities={getActivities().map(({ slug, name }) => ({ slug, name }))}
        values={{
          parkCode: places.some((p) => p.code === park) ? park! : "", title: "", url: "", activity: activity ?? "", access: "free",
          duration: "", description: "", poster: "", trailId: "", publishedAt: new Date().toISOString().slice(0, 10), order: 0, live: true,
        }}
      />
    </>
  );
}
