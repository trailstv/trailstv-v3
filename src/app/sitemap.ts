import type { MetadataRoute } from "next";
import { getActivities, getParks, getTrails } from "@/lib/content";
import { getCampgroundsForPark } from "@/lib/campgrounds";
import { SITE_URL } from "@/lib/site-url";

/** /sitemap.xml: every public page, so search engines find all parks, trails and campgrounds. */
export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();
  const page = (path: string, priority: number, changeFrequency: MetadataRoute.Sitemap[number]["changeFrequency"] = "weekly") => ({ url: `${SITE_URL}${path}`, lastModified: now, changeFrequency, priority });
  const parks = getParks();
  return [
    page("/", 1, "daily"),
    page("/parks", 0.9, "daily"),
    page("/activities", 0.8),
    page("/conditions", 0.8, "daily"),
    page("/pricing", 0.6, "monthly"),
    page("/partners", 0.3, "monthly"),
    page("/sources", 0.3, "monthly"),
    page("/terms", 0.2, "yearly"),
    page("/privacy", 0.2, "yearly"),
    page("/refunds", 0.2, "yearly"),
    ...parks.map((p) => page(`/parks/${p.code}`, 0.9, "daily")),
    ...getActivities().map((a) => page(`/activities/${a.slug}`, 0.7)),
    ...getTrails().map((t) => page(`/trails/${t.id}`, 0.7)),
    ...parks.flatMap((p) => getCampgroundsForPark(p.code)).map((c) => page(`/campgrounds/${c.id}`, 0.5)),
  ];
}
