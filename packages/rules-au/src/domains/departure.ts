import { z } from "zod";
import { zDecimalString } from "@paymentcalcs/calculation-core";
import { zRulePackV1, type RulePackV1 } from "@paymentcalcs/rule-schema";
import { zTaxBracket } from "./income-tax";

const dollars = z.string().regex(/^\d+$/);

/** Rules that apply when an individual stops being an Australian tax resident. */
export const zDepartureRules = z.object({
  /** Legislated resident scale from the 2027-28 income year. */
  residentFrom2027: z.array(zTaxBracket).min(2),
  /** Foreign resident scale from the 2026-27 income year. */
  foreignResident: z.array(zTaxBracket).min(1),
  /** Threshold in a part-year: base + extra x months resident / 12. */
  partYearThreshold: z.object({ base: dollars, fullYearExtra: dollars }),
  capitalGains: z.object({
    /** First day of the indexation and minimum tax rules. */
    reformDate: z.iso.date(),
    discountRate: zDecimalString,
    minimumTaxRate: zDecimalString,
    minimumMonthsHeld: z.number().int(),
    indexFactorDecimals: z.number().int(),
  }),
  withholding: z.object({
    unfrankedDividend: zDecimalString,
    frankedDividend: zDecimalString,
    interest: zDecimalString,
  }),
  companyTaxRateForFranking: zDecimalString,
  foreignResidentCapitalGainsWithholding: zDecimalString,
  workDeductionMaximum: dollars,
  workOffset: z.object({ maximum: dollars, from: z.iso.date() }),
  landTaxNsw: z.object({
    threshold: dollars,
    baseAmount: dollars,
    rate: zDecimalString,
    premiumThreshold: dollars,
    premiumBaseAmount: dollars,
    premiumRate: zDecimalString,
    /** Extra yearly rate on residential land of foreign persons. Citizens abroad are not caught. */
    foreignOwnerSurchargeRate: zDecimalString,
  }),
  mainResidenceAbsenceYears: z.number().int(),
  /**
   * Treaty limits on Australian tax when shares deferred under s 104-165 are
   * sold abroad. years 0 = Australia gives up the tax; n = it keeps it for n years.
   * A destination not listed follows Australian domestic law.
   */
  deferredShareTreaties: z.array(
    z.object({ countries: z.array(z.string().length(2)), years: z.number().int().min(0), basis: z.string() }),
  ),
});
export type DepartureRules = z.infer<typeof zDepartureRules>;
export const zDepartureRulePack = zRulePackV1(zDepartureRules);
export type DepartureRulePack = RulePackV1<DepartureRules>;
