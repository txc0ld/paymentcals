import type { RelocationInput } from "./input";

/**
 * Starting households. Round, made-up figures to edit, not statistics.
 */
export const PROFILE_IDS = ["professional", "investor", "family-office"] as const;
export type ProfileId = (typeof PROFILE_IDS)[number];

const holding = (value: string, costBase: string, yearBought: number) => ({ value, costBase, yearBought, value2027: null });
const NONE = holding("0", "0", 2015);

const assumptions: RelocationInput["assumptions"] = {
  australianShareGrowth: "0.035",
  australianShareYield: "0.04",
  frankedShare: "0.75",
  internationalShareGrowth: "0.055",
  internationalShareYield: "0.02",
  realisedShareOfGrowth: "0.2",
  tradingAccount: false,
  cashRate: "0.04",
  propertyGrowth: "0.04",
  rentalYield: "0.025",
  landShare: "0.5",
  nswLandTax: true,
  cpi: "0.025",
  sellingCostRate: "0.02",
  remittedShare: "0.25",
  lockedCapitalRate: "0.01",
  settleAtEnd: true,
};

export interface ProfileContext {
  asOf: string;
  departure: string;
  destinationCode: string;
  routeId: string;
}

export function profileInput(id: ProfileId, context: ProfileContext): RelocationInput {
  const base = {
    ...context,
    yearsAway: 10,
    regimeId: null,
    plan: {
      shares: "pay",
      replaceShares: true,
      home: "sell",
      investmentProperty: "sell",
      returnsToAustralia: true,
      cashInAustralia: "0",
      saleProceeds: "invest",
    },
  } satisfies Partial<RelocationInput>;
  const household = {
    adults: 2,
    citizenship: "au",
    australianStatus: "citizen",
    temporaryResident: false,
    childrenStartingUniversity: 0,
    firstUniversityYear: 5,
    degreeYears: 3,
  } as const;
  const living = {
    include: true,
    rentInAustralia: "45000",
    homeRentalYield: "0.03",
    rentBasis: "own-home",
    rentAbroad: null,
    schoolFeeAbroad: null,
    schoolBasis: "published",
    universityAustralia: "0",
    universityAbroad: "0",
  } as const;
  const trust = { netAssets: "0", unrealisedGains: "0", distributions: "0", plan: "keep" } as const;
  const wages = (person1: string, person2: string): RelocationInput["income"] => ({
    person1,
    person2,
    person1Abroad: person1,
    person2Abroad: person2,
    investmentsSplitEqually: true,
  });

  switch (id) {
    case "professional":
      return {
        ...base,
        household: { ...household, childrenInSchool: 2 },
        income: wages("180000", "90000"),
        holdings: {
          australianShares: holding("200000", "150000", 2020),
          internationalShares: holding("150000", "110000", 2020),
          australianFunds: "150000",
          cash: "120000",
          home: holding("1600000", "900000", 2016),
          investmentProperty: NONE,
          company: { ...NONE, dividends: "0" },
          trust,
        },
        costs: { relocation: "30000" },
        living: { ...living, spending: "90000", schoolFeeAustralia: "10000", schoolBasis: "same" },
        assumptions,
      };
    case "investor":
      return {
        ...base,
        household: { ...household, childrenInSchool: 2 },
        income: wages("400000", "0"),
        holdings: {
          australianShares: holding("3000000", "1800000", 2018),
          internationalShares: holding("1500000", "1000000", 2019),
          australianFunds: "500000",
          cash: "500000",
          home: holding("3000000", "1300000", 2013),
          investmentProperty: holding("1500000", "900000", 2015),
          company: { ...NONE, dividends: "0" },
          trust,
        },
        costs: { relocation: "60000" },
        living: { ...living, spending: "170000", schoolFeeAustralia: "40000" },
        assumptions,
      };
    case "family-office":
      return {
        ...base,
        household: { ...household, childrenInSchool: 3 },
        income: wages("600000", "0"),
        holdings: {
          australianShares: holding("12000000", "6500000", 2014),
          internationalShares: holding("6000000", "3500000", 2016),
          australianFunds: "1000000",
          cash: "3000000",
          home: holding("12000000", "4500000", 2011),
          investmentProperty: holding("4000000", "2000000", 2012),
          company: { ...holding("5000000", "500000", 2012), dividends: "300000" },
          trust: { netAssets: "8000000", unrealisedGains: "3000000", distributions: "400000", plan: "keep" },
        },
        costs: { relocation: "250000" },
        living: { ...living, spending: "400000", schoolFeeAustralia: "45000" },
        assumptions,
      };
  }
}
