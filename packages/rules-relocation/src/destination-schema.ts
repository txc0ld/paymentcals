import { z } from "zod";
import { zRulePackV1, type RulePackV1 } from "@paymentcalcs/rule-schema";

/**
 * Destination rule shape for the relocation calculator. One pack per
 * destination. Amounts are annual, in the destination's own currency, as
 * decimal strings. Every group carries its own sources and confidence, so a
 * figure nobody could confirm is visible as such instead of blending in.
 */

const amount = z.string().regex(/^\d+(\.\d+)?$/);
const rate = z.string().regex(/^(0|1|0\.\d+)$/);

/**
 * primary    = government, tax authority or legislation read directly
 * secondary  = a professional summary (for example PwC) read directly
 * unverified = no page confirming it could be opened
 */
export const zConfidence = z.enum(["primary", "secondary", "unverified"]);
export type Confidence = z.infer<typeof zConfidence>;

const evidence = {
  sourceIds: z.array(z.string().min(1)),
  confidence: zConfidence,
  note: z.string().optional(),
};

export const zScheduleBracket = z.object({
  over: amount,
  upTo: amount.nullable(),
  rate,
});
export type ScheduleBracket = z.infer<typeof zScheduleBracket>;

/** One tax levied on ordinary income: national, state, canton or city. */
export const zIncomeTaxLayer = z.object({
  name: z.string().min(1),
  /** Deducted from ordinary income before the brackets apply. */
  allowance: amount,
  /** Allowance lost per unit of income above a threshold (UK style). */
  allowanceTaper: z.object({ over: amount, reductionPerUnit: rate }).nullable(),
  brackets: z.array(zScheduleBracket).min(1),
  /** Scales the bracket result: surtax or cantonal/communal multiplier. */
  multiplier: amount,
  /** Non-refundable credit subtracted after the multiplier. */
  credit: amount,
});
export type IncomeTaxLayer = z.infer<typeof zIncomeTaxLayer>;

export const zSocialContribution = z.object({
  name: z.string().min(1),
  rate,
  /** Applies to earnings above floor and up to ceiling. */
  floor: amount,
  ceiling: amount.nullable(),
});
export type SocialContribution = z.infer<typeof zSocialContribution>;

export const zInvestmentTreatment = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("exempt") }),
  /** Added to ordinary income and taxed on the layers. */
  z.object({ kind: z.literal("ordinary"), includedShare: rate, annualExempt: amount }),
  z.object({ kind: z.literal("flat"), rate, includedShare: rate, annualExempt: amount }),
  /** Separate progressive schedule (Spain savings base, US long-term gains). */
  z.object({
    kind: z.literal("schedule"),
    brackets: z.array(zScheduleBracket).min(1),
    /** true = brackets are measured on top of ordinary income (UK, US). */
    stackedOnOrdinary: z.boolean(),
    includedShare: rate,
    annualExempt: amount,
  }),
  /** Ordinary tax on the part brought into the country; the rest untaxed. */
  z.object({ kind: z.literal("remittance") }),
]);
export type InvestmentTreatment = z.infer<typeof zInvestmentTreatment>;

const zInvestmentSet = z.object({
  /** Dividends from companies outside the destination. */
  foreignDividends: zInvestmentTreatment,
  foreignInterest: zInvestmentTreatment,
  /** Net rent from Australian property. */
  foreignRent: zInvestmentTreatment,
  /** Gains on listed shares outside the destination, held over a year. */
  foreignShareGains: zInvestmentTreatment,
});

export const zNewcomerRegime = z.object({
  id: z.string().regex(/^[a-z0-9-]+$/),
  name: z.string().min(1),
  /** null = no end date. */
  years: z.number().int().positive().nullable(),
  eligibility: z.string().min(1),
  openToNewArrivals: z.boolean(),
  /** null = employment income taxed as usual. */
  employmentFlatRate: rate.nullable(),
  /** Share of employment income left out of tax (0 = none). */
  employmentExemptShare: rate,
  investment: z.object({
    foreignDividends: zInvestmentTreatment.nullable(),
    foreignInterest: zInvestmentTreatment.nullable(),
    foreignRent: zInvestmentTreatment.nullable(),
    foreignShareGains: zInvestmentTreatment.nullable(),
  }),
  /** Fixed annual tax or minimum charge. */
  annualCharge: amount,
  annualChargePerExtraFamilyMember: amount,
  ...evidence,
});
export type NewcomerRegime = z.infer<typeof zNewcomerRegime>;

export const zResidencyRoute = z.object({
  id: z.string().regex(/^[a-z0-9-]+$/),
  name: z.string().min(1),
  summary: z.string().min(1),
  localWork: z.enum(["yes", "no", "conditional"]),
  /** Capital tied up (returned later, value at risk). null = none. */
  minimumCapital: z.object({ amount, currency: z.string().length(3) }).nullable(),
  /** Donation or fee that is not returned, for the main applicant and spouse. */
  governmentFees: z.object({ amount, currency: z.string().length(3) }).nullable(),
  minimumAnnualIncome: z.object({ amount, currency: z.string().length(3) }).nullable(),
  basis: z.enum(["free_movement", "job", "income", "investment", "points", "discretion"]),
  leadsToPermanentResidence: z.enum(["yes", "no", "conditional"]),
  openToNewApplicants: z.boolean(),
  ...evidence,
});
export type ResidencyRoute = z.infer<typeof zResidencyRoute>;

export const zDestinationRules = z.object({
  code: z.string().regex(/^[a-z]{2}(-[a-z]+)?$/),
  name: z.string().min(1),
  region: z.enum(["asia-pacific", "middle-east", "europe", "americas", "africa"]),
  /** City or canton the subnational rules assume. */
  referencePlace: z.string().min(1),
  currency: z.string().length(3),
  taxYear: z.object({ label: z.string().min(1), startMonth: z.number().int().min(1).max(12) }),
  taxSystem: z.object({
    kind: z.enum(["none", "territorial", "remittance", "worldwide"]),
    summary: z.string().min(1),
    ...evidence,
  }),
  /** elective = the lower of joint and separate tax applies. */
  coupleFiling: z.enum(["elective", "mandatory"]),
  incomeTax: z.object({
    /** Per person. Empty = no personal income tax. */
    layers: z.array(zIncomeTaxLayer),
    /** Joint schedule on combined income for a married couple; null = separate. */
    coupleLayers: z.array(zIncomeTaxLayer).nullable(),
    /** Statutory deduction from wages only (Japan, for example). */
    employmentDeduction: z.object({ rate, minimum: amount, maximum: amount }).nullable(),
    ...evidence,
  }),
  socialContributions: z.object({
    items: z.array(zSocialContribution),
    deductibleFromIncomeTax: z.boolean(),
    ...evidence,
  }),
  investment: zInvestmentSet.extend(evidence),
  /** Tax on an assumed yearly return instead of actual dividends and gains. */
  deemedReturn: z
    .object({
      rate,
      costThreshold: amount,
      appliesTo: z.enum(["non-australian-shares"]),
      ...evidence,
    })
    .optional(),
  /** true = Australian withholding tax is credited against local tax. */
  creditsForeignTax: z.boolean(),
  wealthTax: z.object({
    /** Annual, on net wealth above the allowance. Empty = none. */
    brackets: z.array(zScheduleBracket),
    allowancePerPerson: amount,
    summary: z.string().min(1),
    ...evidence,
  }),
  regimes: z.array(zNewcomerRegime),
  taxResidence: z.object({ summary: z.string().min(1), dayCount: z.number().int().nullable(), ...evidence }),
  treatyWithAustralia: z.object({
    status: z.enum(["in_force", "signed_not_in_force", "none"]),
    /** Australian withholding caps for portfolio investors; null = no cap. */
    dividendRate: rate.nullable(),
    interestRate: rate.nullable(),
    summary: z.string().min(1),
    ...evidence,
  }),
  routes: z.array(zResidencyRoute).min(1),
  settlement: z.object({
    yearsToPermanentResidence: z.number().nullable(),
    yearsToCitizenshipMin: z.number().nullable(),
    yearsToCitizenshipMax: z.number().nullable(),
    dualCitizenship: z.enum(["allowed", "renounce", "restricted", "unknown"]),
    languageOrCivicsTest: z.boolean().nullable(),
    militaryService: z.boolean().nullable(),
    /** Days a year needed to keep the residence status; null = not stated. */
    daysPerYearToKeepStatus: z.number().int().nullable(),
    summary: z.string().min(1),
    ...evidence,
  }),
  exitTax: z.object({ applies: z.boolean(), summary: z.string().min(1), ...evidence }),
  estateTax: z.object({ applies: z.boolean(), summary: z.string().min(1), ...evidence }),
  propertyForForeigners: z.object({ summary: z.string().min(1), ...evidence }),
  education: z.object({
    /** Highest-placed local universities in a named ranking edition. */
    universities: z.array(
      z.object({ name: z.string().min(1), rank: z.number().int().positive(), ranking: z.string().min(1) }),
    ),
    /** Published annual fee at one named international school. */
    schoolFee: z
      .object({
        school: z.string().min(1),
        low: amount,
        high: amount,
        currency: z.string().length(3),
        schoolYear: z.string().min(1),
      })
      .nullable(),
    ...evidence,
  }),
  watchOuts: z.array(z.string().min(1)),
  pendingChanges: z.array(
    z.object({
      change: z.string().min(1),
      effective: z.string().min(1),
      status: z.enum(["enacted", "proposed", "announced"]),
      sourceIds: z.array(z.string()),
    }),
  ),
  /** What the tax estimate leaves out for this destination. */
  notModelled: z.array(z.string().min(1)),
});
export type DestinationRules = z.infer<typeof zDestinationRules>;

export const zDestinationRulePack = zRulePackV1(zDestinationRules);
export type DestinationRulePack = RulePackV1<DestinationRules>;
