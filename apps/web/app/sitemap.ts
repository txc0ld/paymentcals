import type { MetadataRoute } from "next";
import { calculatorRegistry, routePath } from "@paymentcalcs/calculator-registry";
import { latestRuleRetrievalDate } from "../lib/rule-freshness";
import { relocationRulesLive } from "../lib/relocation/rules-live";
import { CONTENT_UPDATED_AT, SITE_URL } from "../lib/site";
import { STATIC_PATHS } from "../lib/site-paths";

/** A calculator that cannot answer yet stays out of the sitemap. */
const listed = calculatorRegistry.filter((entry) => entry.id !== "AU-PAY-017" || relocationRulesLive);

/** Later of the content release date and the calculator's latest official-source retrieval. */
function lastModifiedFor(id: string): string {
  const packDate = latestRuleRetrievalDate(id);
  return packDate && packDate > CONTENT_UPDATED_AT ? packDate : CONTENT_UPDATED_AT;
}

export default function sitemap(): MetadataRoute.Sitemap {
  const base = SITE_URL;
  return [
    ...STATIC_PATHS.map((path) => ({
      url: `${base}${path}`,
      lastModified: CONTENT_UPDATED_AT,
      changeFrequency: "weekly" as const,
    })),
    ...listed.flatMap((entry) => [
      {
        url: `${base}${routePath(entry)}`,
        lastModified: lastModifiedFor(entry.id),
        changeFrequency: "weekly" as const,
      },
      {
        url: `${base}/methodology/${entry.slug}`,
        lastModified: lastModifiedFor(entry.id),
        changeFrequency: "monthly" as const,
      },
    ]),
  ];
}
