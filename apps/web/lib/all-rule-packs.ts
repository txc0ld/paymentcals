import { allAuRulePacks } from "@paymentcalcs/rules-au";
import { allRelocationPacks } from "@paymentcalcs/rules-relocation";
import type { RulePackV1 } from "@paymentcalcs/rule-schema";

/**
 * Every rule pack on the site, for server-rendered registers and methodology
 * pages. Client code imports the pack set it needs instead: the overseas packs
 * are large and only one calculator uses them.
 */
export const allRulePacks: readonly RulePackV1[] = [...allAuRulePacks, ...allRelocationPacks];
