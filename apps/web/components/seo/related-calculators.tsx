import Link from "next/link";
import { getRegistryEntry, routePath } from "@paymentcalcs/calculator-registry";
import { CATEGORY_HUBS } from "../../lib/category-hubs";
import { relatedCalculators } from "../../lib/related-calculators";

/**
 * Cross-links from a calculator page to its neighbours, its category hub and
 * its methodology page. Registry-driven, server-rendered, plain anchors: the
 * internal-link layer that lets crawlers and readers move between related
 * tools without going back through the directory.
 */
export function RelatedCalculators({ id }: { id: string }) {
  const entry = getRegistryEntry(id);
  if (!entry) return null;
  const related = relatedCalculators(id);
  const hub = CATEGORY_HUBS[entry.category];
  return (
    <section aria-label="Related calculators" className="mx-auto w-full max-w-[100rem] px-4 pb-16 md:px-8">
      <h2 className="mb-6 border-b border-hairline pb-3 font-sans text-sm font-bold uppercase tracking-[0.18em] text-[var(--pc-accent-text)]">
        Related calculators
      </h2>
      <ul className="grid gap-x-12 gap-y-6 md:grid-cols-2 lg:grid-cols-3">
        {related.map((candidate) => (
          <li key={candidate.id} className="grid gap-1">
            <Link
              href={routePath(candidate)}
              className="inline-flex min-h-11 items-center text-base font-semibold tracking-tight text-ink underline decoration-hairline-strong underline-offset-4 hover:decoration-current focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-focus"
            >
              {candidate.displayName}
            </Link>
            <span className="max-w-[58ch] text-[13px] leading-5 text-ink-3">{candidate.seo.description}</span>
          </li>
        ))}
      </ul>
      <p className="mt-8 flex flex-wrap gap-x-8 gap-y-1 font-mono text-[11px] uppercase tracking-[0.14em] text-ink-3">
        {hub ? (
          <Link
            href={hub.path}
            className="inline-flex min-h-11 items-center underline decoration-hairline-strong underline-offset-2 hover:decoration-current focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-focus"
          >
            All {hub.title}
          </Link>
        ) : null}
        <Link
          href={`/methodology/${entry.slug}`}
          className="inline-flex min-h-11 items-center underline decoration-hairline-strong underline-offset-2 hover:decoration-current focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-focus"
        >
          How the {entry.displayName} works
        </Link>
        <Link
          href="/calculators"
          className="inline-flex min-h-11 items-center underline decoration-hairline-strong underline-offset-2 hover:decoration-current focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-focus"
        >
          All calculators
        </Link>
      </p>
    </section>
  );
}
