import type { MetadataRoute } from "next";
import { calculatorRegistry, routePath } from "@paymentcalcs/calculator-registry";
import { pageUpdatedAt } from "../lib/rule-freshness";
import { CONTENT_UPDATED_AT, PRIVACY_UPDATED_AT, SITE_URL } from "../lib/site";
import { STATIC_PATHS } from "../lib/site-paths";

export default function sitemap(): MetadataRoute.Sitemap {
  const base = SITE_URL;
  return [
    ...STATIC_PATHS.map((path) => ({
      url: `${base}${path}`,
      lastModified: path === "/privacy" ? PRIVACY_UPDATED_AT : CONTENT_UPDATED_AT,
      changeFrequency: "weekly" as const,
    })),
    ...calculatorRegistry.flatMap((entry) => [
      {
        url: `${base}${routePath(entry)}`,
        lastModified: pageUpdatedAt(entry.id),
        changeFrequency: "weekly" as const,
      },
      {
        url: `${base}/methodology/${entry.slug}`,
        lastModified: pageUpdatedAt(entry.id),
        changeFrequency: "monthly" as const,
      },
    ]),
  ];
}
