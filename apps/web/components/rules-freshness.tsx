import Link from "next/link";
import { getRegistryEntry } from "@paymentcalcs/calculator-registry";
import { latestRuleRetrievalDate } from "../lib/rule-freshness";

/**
 * Visible freshness signal for a calculator route: the most recent date an
 * official source document was retrieved across the active rule packs this
 * calculator can use. Static and server-rendered from pack data — no clock
 * is read. Renders nothing for calculators that use no rule packs.
 */
export function RulesFreshness({ id }: { id: string }) {
  const entry = getRegistryEntry(id);
  const latest = latestRuleRetrievalDate(id);
  if (!entry || !latest) return null;
  return (
    <p className="mx-auto w-full max-w-[100rem] px-4 pb-10 font-mono text-[11px] uppercase tracking-[0.14em] text-ink-3 md:px-8">
      Statutory rules retrieved from official sources · latest{" "}
      <time dateTime={latest}>{latest}</time> ·{" "}
      <Link
        href={`/methodology/${entry.slug}`}
        className="underline decoration-hairline-strong underline-offset-2 hover:decoration-current focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-focus"
      >
        Methodology
      </Link>
    </p>
  );
}
