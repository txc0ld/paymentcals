import { departureTaxPack, incomeTaxPacks, medicarePacks } from "@paymentcalcs/rules-au";
import type { AuRules } from "./au-tax";

/** The rule set tests run against. */
export const auRules: AuRules = {
  incomeTax: incomeTaxPacks.find((pack) => pack.rulePackId === "au-income-tax-2026-27")!.rules,
  medicare: medicarePacks.find((pack) => pack.rulePackId === "au-medicare-2026-27")!.rules,
  departure: departureTaxPack.rules,
};
