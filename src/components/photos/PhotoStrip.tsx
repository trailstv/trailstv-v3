import { Suspense } from "react";
import { getActivities } from "@/lib/content";
import { getParkPhotos } from "@/lib/photos";
import { PhotoStripClient } from "./PhotoStripClient";

/** Server part: gathers the park's photos (yours first, then NPS). Hidden when there are none. */
export async function PhotoStrip({ parkCode }: { parkCode: string }) {
  const photos = await getParkPhotos(parkCode);
  if (!photos.length) return null;
  const activityNames = Object.fromEntries(getActivities().map((a) => [a.slug, a.name]));
  return (
    <Suspense fallback={null}>
      <PhotoStripClient photos={photos} activityNames={activityNames} />
    </Suspense>
  );
}
