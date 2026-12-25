import { describe, expect, it } from "vitest";
import { departureTaxPack } from "@paymentcalcs/rules-au";
import {
  bracketTax,
  indexationFactor,
  laterGain,
  minimumTaxTopUp,
  netGains,
  num,
  partYearThreshold,
  residentDiscount,
  residentIndexationFactor,
  statutoryReformValue,
} from "./index";

/**
 * Examples 1 to 3 are the published ones in the explanatory statement to the
 * Income Tax Assessment (Methods for Apportioning Capital Gains and Capital
 * Losses) Determination 2026 (F2026L01736).
 */
describe("1 July 2027 split: published examples", () => {
  const artwork = { purchase: num("52000"), improvementsAtReform: num(0), improvementsAtSale: num(0), daysHeld: 6574, daysToReform: 4017 };

  it("example 1: artwork sold at a gain", () => {
    const value = statutoryReformValue({ ...artwork, proceeds: num("150000") });
    expect(value.toFixed(2)).toBe("99342.96");
    expect(value.minus(54000).toFixed(2)).toBe("45342.96");
    const factor = indexationFactor(num("124.65"), num("105.52"));
    expect(factor.toFixed(3)).toBe("1.181");
    // The example rounds the 1 July 2027 value to the cent before indexing it.
    const proceedsAfterCosts = num("147000");
    expect(laterGain(proceedsAfterCosts, num(value.toFixed(2)), factor).toFixed(2)).toBe("29675.96");
  });

  it("example 2: artwork sold at a loss, with no indexation of losses", () => {
    const value = statutoryReformValue({ ...artwork, proceeds: num("44000") });
    expect(value.toFixed(2)).toBe("46953.91");
    expect(value.minus(54000).toFixed(2)).toBe("-7046.09");
    const factor = indexationFactor(num("124.65"), num("105.52"));
    expect(laterGain(num("41000"), value, factor).toFixed(2)).toBe("-5953.91");
  });

  it("example 3: rental property with works", () => {
    const value = statutoryReformValue({
      purchase: num("500000"),
      improvementsAtReform: num("218732.88"),
      improvementsAtSale: num("264917.81"),
      proceeds: num("1600000"),
      daysHeld: 6575,
      daysToReform: 4017,
    });
    expect(value.toFixed(2)).toBe("1129827.83");
    expect(value.minus("743732.88").toFixed(2)).toBe("386094.95");
  });
});

describe("indexation and the discount for time abroad", () => {
  it("rounds the factor half up at three decimals", () => {
    expect(indexationFactor(num("125.43"), num("105.52")).toFixed(3)).toBe("1.189");
    expect(indexationFactor(num("125.43"), num("113.63")).toFixed(3)).toBe("1.104");
    expect(indexationFactor(num("1.0005"), num("1")).toFixed(3)).toBe("1.001");
  });

  it("indexes only for resident days", () => {
    expect(residentIndexationFactor(num("1.2"), num("1")).toFixed(2)).toBe("1.20");
    expect(residentIndexationFactor(num("1.2"), num("0.25")).toFixed(2)).toBe("1.05");
    expect(residentIndexationFactor(num("1.2"), num("0")).toFixed(2)).toBe("1.00");
  });

  it("never turns a gain into a loss through indexation", () => {
    expect(laterGain(num("104"), num("100"), num("1.05")).toString()).toBe("0");
    expect(laterGain(num("105"), num("100"), num("1.05")).toString()).toBe("0");
    expect(laterGain(num("106"), num("100"), num("1.05")).toString()).toBe("1");
    expect(laterGain(num("99"), num("100"), num("1.05")).toString()).toBe("-1");
  });

  it("scales the discount by resident time", () => {
    expect(residentDiscount(num("0.5"), num("1")).toString()).toBe("0.5");
    expect(residentDiscount(num("0.5"), num("0.1")).toString()).toBe("0.05");
    expect(residentDiscount(num("0.5"), num("-1")).toString()).toBe("0");
  });
});

describe("loss order", () => {
  it("takes losses off earlier gains first, before the discount", () => {
    const result = netGains([
      { earlier: num("100"), later: num("50"), discount: num("0.5") },
      { earlier: num("-30"), later: num("0"), discount: num("0.5") },
    ]);
    expect(result.discounted.toString()).toBe("35");
    expect(result.later.toString()).toBe("50");
  });

  it("carries what is left onto later gains and stops at nil", () => {
    const some = netGains([{ earlier: num("20"), later: num("50"), discount: num("0.5") }, { earlier: num("0"), later: num("-40"), discount: num("0") }]);
    expect(some.discounted.toString()).toBe("0");
    expect(some.later.toString()).toBe("30");
    const all = netGains([{ earlier: num("-200"), later: num("50"), discount: num("0.5") }]);
    expect(all.later.toString()).toBe("0");
  });
});

describe("30% minimum tax on later gains", () => {
  const { residentFrom2027, capitalGains } = departureTaxPack.rules;
  it.each([
    ["no other income", "0", "100000", "9748"],
    ["$20,000 of other income", "20000", "100000", "4000"],
    ["$60,000 of other income", "60000", "100000", "0"],
    ["no gain", "60000", "0", "0"],
  ])("%s", (_label, other, gain, extra) => {
    const taxable = num(other).plus(gain) as ReturnType<typeof num>;
    expect(minimumTaxTopUp(taxable, num(gain), residentFrom2027, capitalGains).toString()).toBe(extra);
  });

  it("uses the 2027-28 resident scale", () => {
    expect(bracketTax(num("45000"), residentFrom2027).toString()).toBe("3752");
    expect(bracketTax(num("135000"), residentFrom2027).toString()).toBe("30752");
    expect(bracketTax(num("190000"), residentFrom2027).toString()).toBe("51102");
  });
});

it("gives the ATO's part-year threshold for six months of residency", () => {
  expect(partYearThreshold(6, departureTaxPack.rules).toString()).toBe("15832");
  expect(partYearThreshold(12, departureTaxPack.rules).toString()).toBe("18200");
});
