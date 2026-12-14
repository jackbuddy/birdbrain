import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";

// Only the evergreen pages: individual puzzles would be spoilers in search results.
export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: SITE_URL, changeFrequency: "daily", priority: 1 },
    { url: `${SITE_URL}/archive`, changeFrequency: "daily", priority: 0.5 },
  ];
}
