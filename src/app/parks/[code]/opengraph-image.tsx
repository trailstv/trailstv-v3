import { shareImage, OG_SIZE } from "@/lib/og";
import { getPark } from "@/lib/content";
import { parkHero } from "@/lib/hero";

export const size = OG_SIZE;
export const contentType = "image/png";
export const alt = "TrailsTV park";
export const revalidate = 86400;

/** Share image for a park page: its hero photo and name. */
export default async function Image({ params }: { params: Promise<{ code: string }> }) {
  const park = getPark((await params).code);
  if (!park) return shareImage({ title: "Viewing America's National Parks" });
  return shareImage({ title: park.name, eyebrow: park.states.join(" · "), detail: "Trails, maps and live conditions on TrailsTV", src: (await parkHero(park))?.src });
}
