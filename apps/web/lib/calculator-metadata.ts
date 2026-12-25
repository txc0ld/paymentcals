import type { Metadata } from "next";
import { routePath, type RegistryEntry } from "@paymentcalcs/calculator-registry";
import { SITE_NAME } from "./site";

/**
 * Open Graph block for a page with its own social card. Next merges the
 * `openGraph` key shallowly against the root layout, so every field the root
 * sets is restated here; omitting one would drop it for the page.
 */
export function socialCard(path: string, title: string, description: string, cardId: string): NonNullable<Metadata["openGraph"]> {
  return {
    type: "website",
    siteName: SITE_NAME,
    locale: "en_AU",
    url: path,
    title: `${title} · ${SITE_NAME}`,
    description,
    images: [{ url: `/og/${cardId}`, width: 1200, height: 630, alt: title }],
  };
}

/** Page metadata for a calculator route, from its registry entry only. */
export function calculatorMetadata(entry: RegistryEntry): Metadata {
  const path = routePath(entry);
  return {
    // Absolute: the root template's brand suffix pushed these past the length
    // search results show, cutting the query terms. Google adds the site name.
    title: { absolute: entry.seo.title },
    description: entry.seo.description,
    alternates: { canonical: path },
    openGraph: socialCard(path, entry.seo.title, entry.seo.description, entry.id),
    twitter: {
      card: "summary_large_image",
      title: `${entry.seo.title} · ${SITE_NAME}`,
      description: entry.seo.description,
      images: [`/og/${entry.id}`],
    },
  };
}
