import type { Metadata } from "next";
import { calculatorRegistry } from "@paymentcalcs/calculator-registry";
import { allAuRulePacks } from "@paymentcalcs/rules-au";

export const metadata: Metadata = {
  title: "Changelog",
  description:
    "Every change to PaymentCalcs calculators, engines and rule packs, dated and in the open: new calculators, rule-pack activations and corrections.",
  alternates: { canonical: "/changelog" },
};

const ACTIVE_PACKS = allAuRulePacks.filter((pack) => pack.status === "active").length;
const REVIEW_PACKS = allAuRulePacks.length - ACTIVE_PACKS;

/**
 * Release record, newest first. Dates are the day each change shipped to
 * production; counts in the header are derived from the registry and rule
 * packs at build time so they never drift from the code.
 */
const ENTRIES = [
  {
    date: "2026-12-25",
    title: "Worked figures on every calculator",
    items: [
      "Every calculator page now carries a table of results for common inputs: take-home pay by salary, tax brackets, HECS and HELP repayments by income, stamp duty by state, mortgage repayments by loan size, contractor day rates and more. The tables run on the same engines and verified rule packs as the calculators, and state their assumptions and sources.",
      "The homepage, footer and sources page link straight to the calculators, and each page shows the date it was last updated.",
      "Page titles and descriptions shortened to fit search results. Structured data now describes each calculator as a web application and each methodology page as an article.",
    ],
  },
  {
    date: "2026-09-05",
    title: "Search and answer-engine pass",
    items: [
      "Every calculator page opens with a one-paragraph statement of what it computes, followed by the tool, then related calculators, the category hub and the methodology page.",
      "Methodology pages are retitled and restated as method-and-sources references, linked to their calculators as one entity pair in structured data.",
      "Sitemap entries carry last-modified dates from content releases and official-source retrieval dates; each calculator has its own social card; the whole site is also served as llms-full.txt.",
      "Analytics scripts now load after the page is idle. Copy across FAQs, trust pages and calculator notes rewritten without dash asides.",
    ],
  },
  {
    date: "2026-09-03",
    title: "Polish pass",
    items: [
      "Plus Jakarta Sans and Geist Mono now render as designed (the font variables were scoped one element too low, so every page had silently fallen back to system fonts).",
      "Theme toggle visible in the light theme; rate fields no longer flag an error before anything is typed; touch targets on links and footer rows enlarged.",
    ],
  },
  {
    date: "2026-08-29",
    title: "Query-language alignment",
    items: [
      "Titles, descriptions and FAQ copy aligned to how people actually search (Search Console data): car loans with balloon or residual, conveyancing fees, fortnightly HECS-HELP withholding, salary sacrifice.",
      "Each rule-pack-backed calculator shows the latest official-source retrieval date; methodology pages list every pack source inline with authority and retrieval date.",
    ],
  },
  {
    date: "2026-08-22",
    title: "Agent readiness",
    items: [
      "Every page is also served as markdown on request (Accept: text/markdown), with llms.txt, a developers page and real 404 responses with recovery links.",
      "About, contact, privacy and developer pages published; sitewide Organization and WebSite structured data.",
    ],
  },
  {
    date: "2026-08-21",
    title: "Rule packs activated; 30 calculators",
    items: [
      "Sourced rule packs activated after engines reproduced the regulators' own worked examples; transfer duty now computes for every state and territory from each revenue office's published tables.",
      "Added the income tax bracket explorer, inflation calculator (ABS CPI via the RBA table), super contributions with salary sacrifice and the ATO balance-by-age statistics, and sole-trader mode in the pay calculator.",
    ],
  },
  {
    date: "2026-08-21",
    title: "P0 preview build",
    items: [
      "27 calculators live across pay & tax, property & mortgage, loans & debt, savings and business.",
      "22 rule packs authored from same-day official sources (ATO, QRO, Revenue NSW, SRO Tasmania), all pending human verification before production activation.",
      "Stamp duty for VIC, WA, SA, ACT and NT is intentionally blocked pending transcription of official rates.",
      "Every schedule-producing engine reconciles each period; solver-backed calculators verify their answers through the forward calculation.",
    ],
  },
];

export default function ChangelogPage() {
  return (
    <section className="mx-auto w-full max-w-[100rem] px-4 py-16 md:px-8 md:py-24">
      {/* One measure for header rule and entries: the rule used to run the
       * full container while the entries stopped at 5xl, leaving a ragged edge. */}
      <header className="grid max-w-5xl gap-4 border-b border-hairline pb-10">
        <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-ink-3">
          Release record // Public
        </span>
        <h1 className="text-balance text-[length:var(--pc-text-h2)] font-bold leading-[0.98] tracking-[var(--pc-tracking-tight)] text-ink">
          Changelog
        </h1>
        <p className="max-w-[65ch] text-[15px] leading-7 text-ink-2">
          Current build: {calculatorRegistry.length} calculators, {ACTIVE_PACKS} active rule packs
          {REVIEW_PACKS > 0 ? ` and ${REVIEW_PACKS} in review` : ""}. Rule-pack activations, calculator
          releases and method changes are recorded here; the commit-level history is public in the
          repository.
        </p>
      </header>
      <ol className="rule-grid mt-12 max-w-5xl">
        {ENTRIES.map((entry) => (
          <li key={`${entry.date}-${entry.title}`} className="grid content-start gap-5 bg-surface p-6 md:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] md:p-8">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="text-lg font-bold tracking-tight text-ink">{entry.title}</h2>
              <time dateTime={entry.date} className="font-mono text-[11px] uppercase tracking-[0.14em] text-ink-3">{entry.date}</time>
            </div>
            <ul className="grid gap-2">
              {entry.items.map((item) => (
                <li key={item} className="border-l border-hairline-strong pl-3 text-[14px] leading-6 text-ink-2">
                  {item}
                </li>
              ))}
            </ul>
          </li>
        ))}
      </ol>
    </section>
  );
}
