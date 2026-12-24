import { z } from "zod";
import { zRulePackV1, type RulePackV1 } from "@paymentcalcs/rule-schema";
import { zConfidence } from "./destination-schema";

const positive = z.string().regex(/^\d+(\.\d+)?$/);

/** Exchange rates, living-cost measures, school results and citizenship rights. */
export const zCrossCountryRules = z.object({
  exchangeRates: z.object({
    date: z.iso.date(),
    perAud: z.array(
      z.object({ currency: z.string().length(3), rate: positive, basis: z.enum(["rba", "cross", "peg"]) }),
    ),
    sourceIds: z.array(z.string()),
    note: z.string(),
  }),
  places: z.array(
    z.object({
      code: z.string(),
      /** Day-to-day costs against Sydney, housing left out. 1.000 = same. */
      dailyCostRatio: positive.nullable(),
      dailyCostBasis: z.enum(["un_index", "price_level", "proxy", "none"]),
      dailyCostPlace: z.string(),
      dailyCostSourceIds: z.array(z.string()),
      /** Yearly family-home rent benchmark in US dollars. */
      familyRentUsd: positive.nullable(),
      familyRentBasis: z.enum([
        "us_quarters_allowance",
        "us_fair_market_rent",
        "scaled_from_sydney",
        "none",
      ]),
      familyRentSourceIds: z.array(z.string()),
      pisa: z
        .object({
          year: z.number().int(),
          mathematics: z.number().int(),
          reading: z.number().int(),
          science: z.number().int(),
          sourceIds: z.array(z.string()),
        })
        .nullable(),
    }),
  ),
  citizenships: z.array(
    z.object({
      code: z.string().length(2),
      name: z.string(),
      /** Destination codes (two-letter) the holder may live and work in without a visa. */
      rightToLive: z.array(z.string().length(2)),
      rightToLiveSourceIds: z.array(z.string()),
      /** What acquiring another citizenship does to this one. */
      secondCitizenship: z.enum(["kept", "lost", "permission", "unknown"]),
      note: z.string(),
      sourceIds: z.array(z.string()),
      confidence: zConfidence,
    }),
  ),
});
export type CrossCountryRules = z.infer<typeof zCrossCountryRules>;
export type PlaceCosts = CrossCountryRules["places"][number];
export type Citizenship = CrossCountryRules["citizenships"][number];
export const zCrossCountryRulePack = zRulePackV1(zCrossCountryRules);
export type CrossCountryRulePack = RulePackV1<CrossCountryRules>;
