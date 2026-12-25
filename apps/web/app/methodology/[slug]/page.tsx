import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { calculatorRegistry, routePath } from "@paymentcalcs/calculator-registry";
import { allAuRulePacks } from "@paymentcalcs/rules-au";
import { MethodologyStructuredData } from "../../../components/structured-data";
import { socialCard } from "../../../lib/calculator-metadata";
import { calculatorEngineNote } from "../../../lib/engine-notes";
import { latestRuleRetrievalDate, pageUpdatedAt } from "../../../lib/rule-freshness";

/** §24 / §13.29: one methodology page per calculator, from the registry. */

export function generateStaticParams() {
  return calculatorRegistry.map((entry) => ({ slug: entry.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const entry = calculatorRegistry.find((candidate) => candidate.slug === slug);
  if (!entry) return {};
  // Distinct from the calculator page's title and description on purpose:
  // the two pages target different intents (use the tool vs. audit the method)
  // and must not compete for the same head term.
  const title = `How the ${entry.displayName} Works`;
  return {
    title: { absolute: title },
    description: `The formulas, rule packs, official sources and tests behind the PaymentCalcs ${entry.displayName}, set out so each figure can be checked.`,
    alternates: { canonical: `/methodology/${slug}` },
    openGraph: socialCard(`/methodology/${slug}`, title, `Engines, formulas, rule packs, official sources and verification behind the ${entry.displayName}.`, entry.id),
  };
}

export default async function MethodologyPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const entry = calculatorRegistry.find((candidate) => candidate.slug === slug);
  if (!entry) notFound();

  const packs = allAuRulePacks.filter((pack) => entry.rulePackDependencies.includes(pack.domain));
  const latest = latestRuleRetrievalDate(entry.id);
  const updated = pageUpdatedAt(entry.id);

  return (
    <article className="mx-auto w-full max-w-[100rem] px-4 py-16 md:px-8 md:py-24">
      <MethodologyStructuredData id={entry.id} />
      <p className="mb-4 font-mono text-[10px] uppercase tracking-[0.2em] text-ink-3">
        Methodology · {entry.id} · Updated <time dateTime={updated}>{updated}</time>
      </p>
      <h1 className="max-w-[18ch] text-balance text-[length:var(--pc-text-h2)] font-bold leading-[0.98] tracking-[var(--pc-tracking-tight)] text-ink">
        How the {entry.displayName} works
      </h1>
      <p className="mt-4 max-w-[65ch] text-[15px] leading-7 text-ink-2">
        This page documents how the{" "}
        <Link
          href={routePath(entry)}
          className="underline decoration-hairline-strong underline-offset-2 hover:decoration-current focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-focus"
        >
          {entry.displayName}
        </Link>{" "}
        produces its figures: the engines and formulas it runs, the rule packs it reads statutory
        values from, the official documents those packs cite, and how the engines are verified.
        {latest ? (
          <>
            {" "}
            Official sources were last retrieved on <time dateTime={latest}>{latest}</time>.
          </>
        ) : null}
      </p>

      {/* max-w-5xl is the page measure; the intro above shares it so the
       * section rules and the engine grid line up on the same right edge. */}
      <div className="mt-14 max-w-5xl border-t border-hairline pt-8">
        <h2 className="text-[length:var(--pc-text-h3)] font-bold tracking-tight text-ink">Engines and formulas</h2>
        {/* rule-grid: engine counts are odd as often as not, and a gap-px fill
         * would paint the unfilled cell of the last row as a solid block. */}
        <ul className="rule-grid mt-6 md:grid-cols-2">
          {entry.engineDependencies.map((engineId) => {
            const note = calculatorEngineNote(entry.id, engineId);
            if (!note) return null;
            return (
              <li key={engineId} className="grid content-start gap-2 bg-surface p-6 md:p-8">
                <span className="font-mono text-[11px] uppercase tracking-[0.16em] text-ink-2">
                  {engineId} · {note.name}
                </span>
                <p className="text-[14px] leading-6 text-ink-2">{note.method}</p>
                {note.formulas.length > 0 ? (
                  <p className="font-mono text-[11px] text-ink-3">Registered formulas: {note.formulas.join(" · ")}</p>
                ) : null}
              </li>
            );
          })}
        </ul>

      {packs.length > 0 ? (
        <>
          <h2 className="mt-12 border-t border-hairline pt-8 text-[length:var(--pc-text-h3)] font-bold tracking-tight text-ink">Rule packs</h2>
          <p className="mt-2 text-[14px] leading-6 text-ink-2">
            Statutory values come only from versioned, hash-verified rule packs citing official
            sources. Current status of the packs this calculator can use:
          </p>
          <ul className="mt-4 grid gap-4">
            {packs.map((pack) => (
              <li key={pack.rulePackId} className="grid gap-2 border-b border-hairline pb-4">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <span className="font-mono text-[13px] text-ink">{pack.rulePackId}</span>
                  <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-ink-3">
                    {pack.status} · v{pack.rulesVersion}
                  </span>
                </div>
                <ul className="grid gap-1.5">
                  {pack.sources.map((source) => (
                    <li key={source.sourceId} className="grid gap-0.5 border-l border-hairline-strong pl-3">
                      <a
                        href={source.url}
                        rel="noopener noreferrer"
                        target="_blank"
                        className="inline-flex min-h-11 items-center text-[13px] text-ink underline decoration-hairline-strong underline-offset-2 hover:decoration-current focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-focus"
                      >
                        {source.title}
                      </a>
                      <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-ink-3">
                        {source.authority} · retrieved {source.retrievedAt.slice(0, 10)}
                      </span>
                    </li>
                  ))}
                </ul>
              </li>
            ))}
          </ul>
        </>
      ) : null}

      <h2 className="mt-12 border-t border-hairline pt-8 text-[length:var(--pc-text-h3)] font-bold tracking-tight text-ink">Verification</h2>
      <p className="mt-2 text-[14px] leading-6 text-ink-2">
        Engines carry boundary tests at every bracket edge, property-based tests, reconciliation
        invariants and, where official worked examples exist, tests that reproduce them exactly.
        The full source register is on the <Link href="/sources" className="inline-flex min-h-11 items-center underline decoration-hairline-strong underline-offset-2 hover:decoration-current focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-focus">sources page</Link>.
      </p>

      <p className="mt-12">
        <Link
          href={routePath(entry)}
          className="nexus-primary inline-flex min-h-11 items-center gap-3 bg-accent px-6 py-3 font-mono text-sm font-semibold uppercase tracking-[0.16em] text-accent-contrast focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-focus"
        >
          Open the calculator <span aria-hidden="true">↗</span>
        </Link>
      </p>
      </div>
    </article>
  );
}
