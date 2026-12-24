import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { crossCountryPack, destinationPacks, type DestinationRules } from "@paymentcalcs/rules-relocation";
import {
  STRATEGY_IDS,
  applyStrategy,
  defaultRoute,
  num,
  profileInput,
  runRelocation,
  strategyOf,
  zRelocationInput,
  type ModelRules,
  type RelocationInput,
  type StrategyId,
} from "./index";
import { auRules } from "./test-rules";

const place = (code: string): DestinationRules => destinationPacks.find((pack) => pack.rules.code === code)!.rules;
const australian = crossCountryPack.rules.citizenships.find((entry) => entry.code === "au");
const rulesFor = (code: string): ModelRules => ({ au: auRules, destination: place(code), crossCountry: crossCountryPack.rules });

function scenario(code: string, change: (input: RelocationInput) => void = () => {}, strategy: StrategyId = "clean"): RelocationInput {
  const route = defaultRoute(place(code), australian, true);
  const input = structuredClone(
    profileInput("investor", { asOf: "2026-12", departure: "2027-12", destinationCode: code, routeId: route.id }),
  );
  input.plan = applyStrategy(input.plan, strategy);
  change(input);
  return zRelocationInput.parse(input);
}
const run = (input: RelocationInput) => runRelocation(input, rulesFor(input.destinationCode));
const dollars = (value: { toFixed(places: number): string }) => Number(value.toFixed(2));

/** Same tax, costs and pay in both places: nothing owned, no living costs. */
const emptyHousehold = (input: RelocationInput) => {
  const none = { value: "0", costBase: "0", yearBought: 2015, value2027: null };
  input.holdings = {
    ...input.holdings,
    australianShares: none,
    internationalShares: none,
    home: none,
    investmentProperty: none,
    cash: "0",
  };
  input.living.include = false;
  input.costs.relocation = "0";
  input.assumptions.cpi = "0";
  input.assumptions.cashRate = "0";
};

describe("exit tax, worked by hand", () => {
  it("leaving before 1 July 2027: half the gain at 2026-27 rates", () => {
    const input = scenario("ae", (draft) => {
      emptyHousehold(draft);
      draft.asOf = "2027-06";
      draft.departure = "2027-06";
      draft.household.adults = 1;
      draft.income = { ...draft.income, person1: "0", person1Abroad: "0" };
      draft.holdings.australianShares = { value: "300000", costBase: "100000", yearBought: 2015, value2027: null };
      draft.assumptions.australianShareYield = "0";
    });
    const result = run(input);
    // Taxable gain 100,000: 4,020 + 30% of 55,000 = 20,520, plus 2% levy.
    expect(dollars(result.exitTax)).toBe(22520);
    expect(dollars(result.exitItems[0]!.earlierGain)).toBe(200000);
    expect(dollars(result.exitItems[0]!.laterGain)).toBe(0);
  });

  it("leaving after it: earlier half discounted, later part indexed and taxed at 30%", () => {
    const input = scenario("ae", (draft) => {
      emptyHousehold(draft);
      draft.asOf = "2028-06";
      draft.departure = "2028-06";
      draft.household.adults = 1;
      draft.income = { ...draft.income, person1: "0", person1Abroad: "0" };
      draft.holdings.australianShares = { value: "400000", costBase: "100000", yearBought: 2015, value2027: "300000" };
      draft.assumptions.australianShareYield = "0";
      draft.assumptions.cpi = "0.04";
    });
    const result = run(input);
    // Factor: three quarters at 4% a year = 1.029852, rounded to 1.030.
    // Later gain 400,000 - 309,000 = 91,000; earlier 200,000 at half = 100,000.
    expect(dollars(result.exitItems[0]!.laterGain)).toBe(91000);
    // Tax on 191,000 = 51,552. The later gain already bears more than 30%.
    expect(dollars(result.exitTax)).toBe(51552 + 3820);
  });

  it("uses the part-year threshold in the year of departure", () => {
    const leave = (month: string) =>
      dollars(
        run(
          scenario("ae", (draft) => {
            emptyHousehold(draft);
            draft.asOf = month;
            draft.departure = month;
            draft.household.adults = 1;
            draft.income = { ...draft.income, person1: "0", person1Abroad: "0" };
            draft.holdings.australianShares = { value: "300000", costBase: "100000", yearBought: 2015, value2027: null };
            draft.assumptions.australianShareYield = "0";
          }),
        ).exitTax,
      );
    // December: threshold 15,832, so 2,368 more is taxed at 15%, and half the levy.
    expect(leave("2026-12")).toBeCloseTo(20520 + 2368 * 0.15 + 1000, 2);
  });

  it("charges nothing when shares are deferred, sold later or held by a temporary resident", () => {
    expect(dollars(run(scenario("sg", undefined, "return-defer")).exitTax)).toBe(0);
    expect(dollars(run(scenario("sg", undefined, "sell-abroad")).exitTax)).toBe(0);
    const temporary = run(
      scenario("sg", (draft) => {
        draft.household.temporaryResident = true;
        draft.plan.investmentProperty = "keep";
      }),
    );
    expect(dollars(temporary.exitTax)).toBe(0);
  });

  it("splits the tax across items without losing a cent", () => {
    const result = run(scenario("sg"));
    const total = result.exitItems.reduce((sum, item) => sum.plus(item.tax) as typeof sum, num("0"));
    expect(total.minus(result.exitTax).abs().lessThan("0.01")).toBe(true);
    expect(result.exitItems.find((item) => item.id === "home")!.treatment).toBe("exempt-sale");
  });
});

describe("the comparison", () => {
  it("is zero when nothing differs but the address", () => {
    const input = scenario("ae", (draft) => {
      emptyHousehold(draft);
      draft.income = { person1: "0", person2: "0", person1Abroad: "0", person2Abroad: "0", investmentsSplitEqually: true };
    });
    expect(dollars(run(input).net)).toBe(0);
  });

  it("is only the tax difference for a wage earner with no assets", () => {
    const input = scenario("ae", (draft) => {
      emptyHousehold(draft);
      draft.household.adults = 1;
      draft.yearsAway = 1;
      draft.income = { ...draft.income, person1: "101000", person1Abroad: "101000" };
    });
    // Resident tax on 101,000 of wages is 22,002 (see the tax tests).
    expect(dollars(run(input).net)).toBeCloseTo(22002, 0);
  });

  it("adds up, for every destination and every way of leaving", () => {
    for (const pack of destinationPacks) {
      for (const strategy of STRATEGY_IDS) {
        const result = runRelocation(scenario(pack.rules.code, undefined, strategy), rulesFor(pack.rules.code), { everyYear: false });
        const parts = Object.values(result.components).reduce((sum, part) => sum.plus(part) as typeof sum, num("0"));
        expect(parts.minus(result.net).abs().lessThan("0.01"), `${pack.rules.code} ${strategy}`).toBe(true);
        expect(result.leaveWealth.minus(result.stayWealth).minus(result.net).abs().lessThan("0.01")).toBe(true);
        expect(result.years.at(-1)!.position.minus(result.net).abs().lessThan("0.01")).toBe(true);
      }
    }
  });

  it("keeps the stay side identical whatever the destination", () => {
    const stay = new Set(["sg", "gb", "ae", "nz"].map((code) => run(scenario(code)).stayWealth.toFixed(2)));
    expect(stay.size).toBe(1);
  });

  it("treats property growth the same on both sides when the home is kept", () => {
    const at = (growth: string) =>
      run(
        scenario("ae", (draft) => {
          draft.assumptions.propertyGrowth = growth;
          draft.holdings.investmentProperty = { value: "0", costBase: "0", yearBought: 2015, value2027: null };
          draft.yearsAway = 5;
        }, "return-pay"),
      );
    // Rent changes the cash balance a little; the home's own growth cancels out.
    const gap = dollars(at("0.06").components.assetGrowth) - dollars(at("0.02").components.assetGrowth);
    expect(Math.abs(gap)).toBeLessThan(2000);
    expect(dollars(at("0.06").closing.leaveAustralianTax)).toBe(0);
  });

  it("makes selling the home worse as assumed property growth rises", () => {
    const net = (growth: string) => dollars(run(scenario("sg", (draft) => void (draft.assumptions.propertyGrowth = growth))).net);
    expect(net("0")).toBeGreaterThan(net("0.03"));
    expect(net("0.03")).toBeGreaterThan(net("0.06"));
  });

  it("counts wages abroad only on routes that allow local work", () => {
    const input = scenario("ky", (draft) => void (draft.routeId = "residency-certificate-independent-means"));
    const result = run(input);
    expect(result.flags).toContain("no-local-work");
    expect(dollars(result.firstYear.workIncome)).toBe(-400000);
  });

  it("applies a newcomer regime only while it lasts", () => {
    const result = run(scenario("nz", (draft) => void (draft.regimeId = "transitional-resident")));
    expect(result.years.map((row) => row.regime !== null)).toEqual([true, true, true, true, false, false, false, false, false, false]);
    expect(result.years[3]!.destinationTax.lessThan(result.years[4]!.destinationTax)).toBe(true);
  });

  it("stops school fees when university starts", () => {
    const result = run(
      scenario("sg", (draft) => {
        draft.household.childrenStartingUniversity = 1;
        draft.household.firstUniversityYear = 3;
        draft.living.schoolFeeAbroad = "50000";
        draft.living.schoolFeeAustralia = "40000";
      }),
    );
    const change = result.years[1]!.livingCosts.minus(result.years[2]!.livingCosts);
    // Two children cost 10,000 more each abroad; from year 3 only one does.
    expect(dollars(change)).toBe(-10000);
  });
});

describe("selling after the move", () => {
  it("exempts a home let for up to six years and taxes only the years beyond", () => {
    const tax = (years: number) =>
      dollars(
        run(
          scenario("ae", (draft) => {
            draft.yearsAway = years;
            draft.holdings.investmentProperty = { value: "0", costBase: "0", yearBought: 2015, value2027: null };
          }, "return-pay"),
        ).closing.leaveAustralianTax,
      );
    expect(tax(6)).toBe(0);
    expect(tax(7)).toBeGreaterThan(0);
    expect(tax(10)).toBeGreaterThan(tax(7));
  });

  it("taxes a home sold from abroad with no exemption, and shows the 15% held back", () => {
    const result = run(scenario("ae", undefined, "sell-abroad"));
    expect(result.flags).toContain("home-sold-abroad");
    expect(result.closing.withheldAtSettlement.greaterThan(0)).toBe(true);
    expect(result.closing.leaveAustralianTax.greaterThan(run(scenario("ae", undefined, "return-pay")).closing.leaveAustralianTax)).toBe(true);
  });

  it("follows the treaty on deferred shares: none for the UK, four years for Switzerland", () => {
    const onlyShares = (draft: RelocationInput) => {
      const none = { value: "0", costBase: "0", yearBought: 2015, value2027: null };
      draft.holdings.home = none;
      draft.holdings.investmentProperty = none;
    };
    const tax = (code: string, years: number) =>
      dollars(run(scenario(code, (draft) => { onlyShares(draft); draft.yearsAway = years; }, "sell-abroad")).closing.leaveAustralianTax);
    expect(tax("gb", 3)).toBe(0);
    expect(tax("ch", 4)).toBeGreaterThan(0);
    expect(tax("ch", 5)).toBe(0);
    expect(tax("ae", 10)).toBeGreaterThan(0);
  });

  it("resets shares to market value on return, but taxes them abroad for people who stay away", () => {
    const back = run(scenario("gb"));
    const away = run(scenario("gb", (draft) => void (draft.plan.returnsToAustralia = false)));
    expect(dollars(back.closing.leaveDestinationTax)).toBe(0);
    expect(away.closing.leaveDestinationTax.greaterThan(0)).toBe(true);
  });

  it("puts a figure on the home's gain to 30 June 2027 when leaving before that date", () => {
    const early = run(scenario("ae", (draft) => void (draft.departure = "2027-03"), "return-defer"));
    expect(early.flags).toContain("home-kept-over-reform");
    expect(early.homeTaxAtRisk!.greaterThan(0)).toBe(true);
    expect(run(scenario("ae", undefined, "return-defer")).homeTaxAtRisk).toBeNull();
  });

  it("counts no closing tax on either side when settlement is off", () => {
    const result = run(scenario("sg", (draft) => void (draft.assumptions.settleAtEnd = false)));
    expect(dollars(result.components.closingTax)).toBe(0);
    expect(dollars(result.components.closingSellingCosts)).toBe(0);
  });
});

describe("plans and input checks", () => {
  it("recognises the four standard plans and calls the rest custom", () => {
    for (const id of STRATEGY_IDS) expect(strategyOf(scenario("sg", undefined, id).plan)).toBe(id);
    expect(strategyOf({ ...scenario("sg").plan, investmentProperty: "keep" })).toBe("custom");
  });
  it("rejects a plan that needs a return without one", () => {
    const input = scenario("sg", undefined, "return-defer");
    expect(zRelocationInput.safeParse({ ...input, plan: { ...input.plan, returnsToAustralia: false } }).success).toBe(false);
    expect(zRelocationInput.safeParse({ ...input, departure: "2026-11" }).success).toBe(false);
  });
});

describe("properties", () => {
  const codes = destinationPacks.map((pack) => pack.rules.code);
  it("reconciles and stays finite for random households", () => {
    fc.assert(
      fc.property(
        fc.record({
          code: fc.constantFrom(...codes),
          strategy: fc.constantFrom(...STRATEGY_IDS),
          years: fc.integer({ min: 1, max: 15 }),
          month: fc.integer({ min: 0, max: 60 }),
          wage: fc.integer({ min: 0, max: 900000 }),
          shares: fc.integer({ min: 0, max: 9000000 }),
          cost: fc.integer({ min: 0, max: 9000000 }),
          home: fc.integer({ min: 0, max: 9000000 }),
          bought: fc.integer({ min: 1990, max: 2026 }),
          cash: fc.integer({ min: 0, max: 2000000 }),
          growth: fc.integer({ min: -20, max: 120 }),
          trading: fc.boolean(),
          settle: fc.boolean(),
          adults: fc.constantFrom(1 as const, 2 as const),
        }),
        (sample) => {
          const input = scenario(
            sample.code,
            (draft) => {
              const month = 12 * 2026 + 11 + sample.month;
              draft.departure = `${Math.floor(month / 12)}-${String((month % 12) + 1).padStart(2, "0")}`;
              draft.yearsAway = sample.years;
              draft.household.adults = sample.adults;
              draft.income.person1 = draft.income.person1Abroad = String(sample.wage);
              draft.holdings.australianShares = { value: String(sample.shares), costBase: String(sample.cost), yearBought: sample.bought, value2027: null };
              draft.holdings.home = { value: String(sample.home), costBase: String(Math.round(sample.home / 2)), yearBought: sample.bought, value2027: null };
              draft.holdings.cash = String(sample.cash);
              draft.assumptions.australianShareGrowth = (sample.growth / 1000).toFixed(3).replace(/^(-?)0\.000$/, "0");
              draft.assumptions.tradingAccount = sample.trading;
              draft.assumptions.settleAtEnd = sample.settle;
            },
            sample.strategy,
          );
          const result = runRelocation(input, rulesFor(sample.code), { everyYear: false });
          return result.net.isFinite() && !result.exitTax.isNegative();
        },
      ),
      { numRuns: 150 },
    );
  });
});
