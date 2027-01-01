import { shareImage, OG_SIZE } from "@/lib/og";
import { getPark } from "@/lib/content";
import { parkHero } from "@/lib/hero";

export const size = OG_SIZE;
export const contentType = "image/png";
export const alt = "TrailsTV: Viewing America's National Parks";
export const revalidate = 86400;

/** Default share image for pages without their own. */
export default async function Image() {
  const park = getPark("yose") ?? getPark("zion");
  return shareImage({ title: "Viewing America's National Parks", detail: "Trails, maps, live conditions and park videos", src: park ? (await parkHero(park))?.src : null });
}
