import { getRegistryEntry } from "@paymentcalcs/calculator-registry";
import { allAuRulePacks } from "@paymentcalcs/rules-au";
import { CONTENT_UPDATED_AT } from "./site";

/**
 * The most recent date an official source document was retrieved across the
 * active rule packs a calculator can use, or null when it uses no packs.
 * Static pack data only — no clock is read.
 */
export function latestRuleRetrievalDate(id: string): string | null {
  const entry = getRegistryEntry(id);
  if (!entry || entry.rulePackDependencies.length === 0) return null;
  const dates = allAuRulePacks
    .filter((pack) => entry.rulePackDependencies.includes(pack.domain) && pack.status === "active")
    .flatMap((pack) => pack.sources.map((source) => source.retrievedAt.slice(0, 10)));
  if (dates.length === 0) return null;
  return dates.sort()[dates.length - 1] ?? null;
}

/**
 * Date a calculator or methodology page last changed: the later of the content
 * release and the latest official-source retrieval behind it. The sitemap, the
 * structured data and the visible date all read this one value.
 */
export function pageUpdatedAt(id: string): string {
  const packDate = latestRuleRetrievalDate(id);
  return packDate && packDate > CONTENT_UPDATED_AT ? packDate : CONTENT_UPDATED_AT;
}
