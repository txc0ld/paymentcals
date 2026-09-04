import type { MetadataRoute } from "next";
import { calculatorRegistry, routePath } from "@paymentcalcs/calculator-registry";
import { latestRuleRetrievalDate } from "../lib/rule-freshness";
import { CONTENT_UPDATED_AT, SITE_URL } from "../lib/site";

/** Later of the content release date and the calculator's latest official-source retrieval. */
function lastModifiedFor(id: string): string {
  const packDate = latestRuleRetrievalDate(id);
  return packDate && packDate > CONTENT_UPDATED_AT ? packDate : CONTENT_UPDATED_AT;
}

export default function sitemap(): MetadataRoute.Sitemap {
  const base = SITE_URL;
  const staticPages = [
    "",
    "/calculators",
    "/au/pay-tax",
    "/au/property-mortgage",
    "/au/loans-debt",
    "/au/business",
    "/global/savings-investing",
    "/sources",
    "/changelog",
    "/about",
    "/contact",
    "/privacy",
    "/developers",
  ];
  return [
    ...staticPages.map((path) => ({
      url: `${base}${path}`,
      lastModified: CONTENT_UPDATED_AT,
      changeFrequency: "weekly" as const,
    })),
    ...calculatorRegistry.flatMap((entry) => [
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
