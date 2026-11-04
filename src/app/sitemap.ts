import type { MetadataRoute } from "next";
import { siteConfig } from "@/config/site";
import { getCountrySlugs } from "@/lib/content/country";

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = siteConfig.url.replace(/\/$/, "");
  const now = new Date();
  const pages = ["", "/a-propos", "/contact", "/rendez-vous", "/confidentialite", "/mentions-legales"].map((p) => ({
    url: `${base}${p}`,
    lastModified: now,
    changeFrequency: p === "" ? ("weekly" as const) : ("monthly" as const),
    priority: p === "" ? 1 : 0.6,
  }));
  const countries = (await getCountrySlugs()).map((slug) => ({
    url: `${base}/pays/${slug}`,
    lastModified: now,
    changeFrequency: "weekly" as const,
    priority: 0.9,
  }));
  return [...pages, ...countries];
}
