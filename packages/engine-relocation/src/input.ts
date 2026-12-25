import { z } from "zod";

const dollars = z.string().regex(/^\d{1,12}(\.\d{1,2})?$/, "Enter a dollar amount");
const percent = z.string().regex(/^-?(0|1|0\.\d{1,8})$/, "Enter a rate");
const optionalDollars = dollars.nullable();
const year = z.number().int().min(1950).max(2100);
const count = z.number().int().min(0).max(10);

const holding = z.object({
  value: dollars,
  costBase: dollars,
  yearBought: year,
  /** Market value on 30 June 2027; null = estimated from the growth rate. */
  value2027: optionalDollars,
});

export const zMovePlan = z.object({
  shares: z.enum(["pay", "defer-return", "defer-sell"]),
  /** true = sold and rebought through an account outside Australia. */
  replaceShares: z.boolean(),
  home: z.enum(["sell", "rent-return", "sell-abroad"]),
  investmentProperty: z.enum(["keep", "sell", "sell-abroad"]),
  returnsToAustralia: z.boolean(),
  /** Share of cash left with Australian banks. */
  cashInAustralia: percent,
  /** Where property sale money goes. */
  saleProceeds: z.enum(["invest", "cash"]),
});
export type MovePlan = z.infer<typeof zMovePlan>;

/** Rates are decimal strings: "0.05" is 5%. Amounts are in today's dollars. */
export const zRelocationInput = z
  .object({
    /** The month the entered values are for. */
    asOf: z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/),
    /** Australian residency ends on the last day of this month. */
    departure: z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/),
    yearsAway: z.number().int().min(1).max(30),
    destinationCode: z.string(),
    routeId: z.string(),
    regimeId: z.string().nullable(),
    household: z.object({
      adults: z.union([z.literal(1), z.literal(2)]),
      citizenship: z.string().length(2),
      australianStatus: z.enum(["citizen", "permanent-resident", "other"]),
      temporaryResident: z.boolean(),
      childrenInSchool: count,
      childrenStartingUniversity: count,
      firstUniversityYear: z.number().int().min(1).max(30),
      degreeYears: z.number().int().min(1).max(10),
    }),
    income: z.object({
      person1: dollars,
      person2: dollars,
      person1Abroad: dollars,
      person2Abroad: dollars,
      investmentsSplitEqually: z.boolean(),
    }),
    holdings: z.object({
      australianShares: holding,
      internationalShares: holding,
      /** Part of the international shares held through Australian funds. */
      australianFunds: dollars,
      cash: dollars,
      home: holding,
      investmentProperty: holding,
      company: holding.extend({ dividends: dollars }),
      trust: z.object({
        netAssets: dollars,
        unrealisedGains: dollars,
        distributions: dollars,
        plan: z.enum(["keep", "move"]),
      }),
    }),
    plan: zMovePlan,
    costs: z.object({ relocation: dollars }),
    living: z.object({
      include: z.boolean(),
      spending: dollars,
      /** Rent paid in Sydney when no home is owned. */
      rentInAustralia: dollars,
      homeRentalYield: percent,
      rentBasis: z.enum(["own-home", "typical-home"]),
      rentAbroad: optionalDollars,
      schoolFeeAustralia: dollars,
      schoolFeeAbroad: optionalDollars,
      /** published = the fee at one named international school there. */
      schoolBasis: z.enum(["published", "same"]),
      universityAustralia: dollars,
      universityAbroad: dollars,
    }),
    assumptions: z.object({
      australianShareGrowth: percent,
      australianShareYield: percent,
      frankedShare: percent,
      internationalShareGrowth: percent,
      internationalShareYield: percent,
      realisedShareOfGrowth: percent,
      tradingAccount: z.boolean(),
      cashRate: percent,
      propertyGrowth: percent,
      rentalYield: percent,
      landShare: percent,
      nswLandTax: z.boolean(),
      cpi: percent,
      sellingCostRate: percent,
      remittedShare: percent,
      lockedCapitalRate: percent,
      /** true = everything is sold and taxed at the end, on both paths. */
      settleAtEnd: z.boolean(),
    }),
  })
  .superRefine((input, context) => {
    const issue = (path: (string | number)[], message: string) => context.addIssue({ code: "custom", path, message });
    if (input.departure < input.asOf) issue(["departure"], "Choose a departure month that has not passed");
    if (!input.plan.returnsToAustralia && (input.plan.shares === "defer-return" || input.plan.home === "rent-return")) {
      issue(["plan", "returnsToAustralia"], "This plan needs a return to Australia");
    }
    if (input.plan.replaceShares && input.plan.shares !== "pay") {
      issue(["plan", "replaceShares"], "Shares sold before leaving can't also be deferred");
    }
  });
export type RelocationInput = z.infer<typeof zRelocationInput>;

export const STRATEGY_IDS = ["clean", "return-defer", "return-pay", "sell-abroad"] as const;
export type StrategyId = (typeof STRATEGY_IDS)[number];

/** The four standard ways to leave. Anything else is a custom plan. */
export const STRATEGY_PLANS: Record<StrategyId, Omit<MovePlan, "saleProceeds" | "returnsToAustralia"> & { returnsToAustralia: boolean | null }> = {
  clean: {
    shares: "pay",
    replaceShares: true,
    home: "sell",
    investmentProperty: "sell",
    returnsToAustralia: null,
    cashInAustralia: "0",
  },
  "return-defer": {
    shares: "defer-return",
    replaceShares: false,
    home: "rent-return",
    investmentProperty: "keep",
    returnsToAustralia: true,
    cashInAustralia: "1",
  },
  "return-pay": {
    shares: "pay",
    replaceShares: false,
    home: "rent-return",
    investmentProperty: "keep",
    returnsToAustralia: true,
    cashInAustralia: "1",
  },
  "sell-abroad": {
    shares: "defer-sell",
    replaceShares: false,
    home: "sell-abroad",
    investmentProperty: "sell-abroad",
    returnsToAustralia: null,
    cashInAustralia: "1",
  },
};

export function applyStrategy(plan: MovePlan, id: StrategyId): MovePlan {
  const preset = STRATEGY_PLANS[id];
  return { ...plan, ...preset, returnsToAustralia: preset.returnsToAustralia ?? plan.returnsToAustralia };
}

export function strategyOf(plan: MovePlan): StrategyId | "custom" {
  for (const id of STRATEGY_IDS) {
    const preset = applyStrategy(plan, id);
    if ((Object.keys(preset) as Array<keyof MovePlan>).every((key) => preset[key] === plan[key])) return id;
  }
  return "custom";
}
