import { getRegistryEntry, routePath } from "@paymentcalcs/calculator-registry";
import { pageUpdatedAt } from "../lib/rule-freshness";
import { SITE_URL } from "../lib/site";
import { CATEGORY_LABELS } from "./calculator-directory";

/** Stable node id for a calculator's WebApplication, shared with the methodology page's `about`. */
export function calculatorNodeId(path: string): string {
  return `${SITE_URL}${path}#app`;
}

/**
 * C7 — WebApplication + BreadcrumbList JSON-LD for a calculator route,
 * generated from the registry entry and rule-pack data only (no fabricated
 * ratings, reviews or claims). The breadcrumb mirrors the real route
 * hierarchy: the category segment of `routePath` is itself a page (e.g.
 * /au/pay-tax). `dateModified` is the date the page shows.
 */
export function CalculatorStructuredData({ id }: { id: string }) {
  const entry = getRegistryEntry(id);
  if (!entry) return null;
  const path = routePath(entry);
  const url = `${SITE_URL}${path}`;
  const categoryPath = path.slice(0, path.lastIndexOf("/"));
  const data = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebApplication",
        "@id": calculatorNodeId(path),
        name: entry.displayName,
        headline: entry.seo.title,
        description: entry.seo.description,
        url,
        mainEntityOfPage: url,
        applicationCategory: "FinanceApplication",
        browserRequirements: "Requires JavaScript",
        operatingSystem: "Any",
        inLanguage: "en-AU",
        isAccessibleForFree: true,
        offers: { "@type": "Offer", price: "0", priceCurrency: "AUD" },
        dateModified: pageUpdatedAt(id),
        // Entity links to the sitewide nodes in the root layout graph.
        creator: { "@id": `${SITE_URL}/#organization` },
        publisher: { "@id": `${SITE_URL}/#organization` },
        isPartOf: { "@id": `${SITE_URL}/#website` },
        subjectOf: { "@type": ["Article", "TechArticle"], "@id": `${SITE_URL}/methodology/${entry.slug}#article` },
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: SITE_URL },
          {
            "@type": "ListItem",
            position: 2,
            name: CATEGORY_LABELS[entry.category] ?? entry.category,
            item: `${SITE_URL}${categoryPath}`,
          },
          { "@type": "ListItem", position: 3, name: entry.displayName, item: url },
        ],
      },
    ],
  };
  // Static JSON built from the registry — no user input reaches this markup.
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data) }} />;
}

/**
 * Article + BreadcrumbList JSON-LD for a methodology page: the article is
 * `about` the calculator's WebApplication node, so the two pages are
 * linked as one entity pair rather than competing as near-duplicates.
 */
export function MethodologyStructuredData({ id }: { id: string }) {
  const entry = getRegistryEntry(id);
  if (!entry) return null;
  const path = routePath(entry);
  const url = `${SITE_URL}/methodology/${entry.slug}`;
  const data = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": ["Article", "TechArticle"],
        "@id": `${url}#article`,
        headline: `How the ${entry.displayName} works`,
        description: `Engines, formulas, rule packs, official sources and verification behind the ${entry.displayName}.`,
        url,
        mainEntityOfPage: url,
        inLanguage: "en-AU",
        isAccessibleForFree: true,
        dateModified: pageUpdatedAt(id),
        about: { "@id": calculatorNodeId(path) },
        author: { "@id": `${SITE_URL}/#organization` },
        publisher: { "@id": `${SITE_URL}/#organization` },
        isPartOf: { "@id": `${SITE_URL}/#website` },
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: SITE_URL },
          { "@type": "ListItem", position: 2, name: entry.displayName, item: `${SITE_URL}${path}` },
          { "@type": "ListItem", position: 3, name: "Methodology", item: url },
        ],
      },
    ],
  };
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data) }} />;
}
