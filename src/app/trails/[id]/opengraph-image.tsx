import { shareImage, OG_SIZE } from "@/lib/og";
import { getPark, getTrail } from "@/lib/content";
import { parkHero } from "@/lib/hero";

export const size = OG_SIZE;
export const contentType = "image/png";
export const alt = "TrailsTV trail";
export const revalidate = 86400;

/** Share image for a trail page: the park's photo with the trail name and stats. */
export default async function Image({ params }: { params: Promise<{ id: string }> }) {
  const t = getTrail((await params).id);
  const park = t ? getPark(t.parkCode) : undefined;
  if (!t || !park) return shareImage({ title: "Viewing America's National Parks" });
  const stats = [t.distanceMi ? `${t.distanceMi} mi` : "", t.gainFt ? `${t.gainFt.toLocaleString()} ft gain` : "", t.difficulty ? t.difficulty.replace("-", " ") : ""].filter(Boolean).join(" · ");
  return shareImage({ title: t.name, eyebrow: park.name, detail: stats || undefined, src: (await parkHero(park))?.src });
}
