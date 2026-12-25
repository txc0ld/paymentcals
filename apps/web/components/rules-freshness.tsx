import Link from "next/link";
import { getRegistryEntry } from "@paymentcalcs/calculator-registry";
import { latestRuleRetrievalDate, pageUpdatedAt } from "../lib/rule-freshness";

/**
 * Visible freshness signal for a calculator route: when the page last changed
 * and, for calculators that use rule packs, the most recent date an official
 * source document was retrieved. Static and server-rendered, no clock is read.
 */
export function RulesFreshness({ id }: { id: string }) {
  const entry = getRegistryEntry(id);
  const latest = latestRuleRetrievalDate(id);
  if (!entry) return null;
  const updated = pageUpdatedAt(id);
  return (
    <p className="mx-auto w-full max-w-[100rem] px-4 pb-10 font-mono text-[11px] uppercase tracking-[0.14em] text-ink-3 md:px-8">
      Page updated <time dateTime={updated}>{updated}</time> ·{" "}
      {latest ? (
        <>
          Statutory rules retrieved from official sources · latest <time dateTime={latest}>{latest}</time> ·{" "}
        </>
      ) : null}
      <Link
        href={`/methodology/${entry.slug}`}
        className="underline decoration-hairline-strong underline-offset-2 hover:decoration-current focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-focus"
      >
        Methodology
      </Link>
    </p>
  );
}
