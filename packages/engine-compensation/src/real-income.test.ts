import { describe, expect, it } from "vitest";
import { Dec } from "@paymentcalcs/calculation-core";
import { cpiPack, wpiPack } from "@paymentcalcs/rules-au";
import {
  CpiRangeError,
  computeRealIncome,
  computeRealIncomeForMonths,
  computeRealIncomeForSameQuarters,
  quarterAtOrBefore,
  quarterMonthBounds,
} from "./real-income";

const rules = cpiPack.rules;
const first = rules.quarters[0]!;
const last = rules.quarters[rules.quarters.length - 1]!;

describe("quarterAtOrBefore", () => {
  it("snaps a mid-quarter date back to the published quarter", () => {
    const q = quarterAtOrBefore(rules, "2021-02-14");
    expect(q.date <= "2021-02-14").toBe(true);
    const next = rules.quarters[rules.quarters.indexOf(q) + 1];
    expect(next && next.date > "2021-02-14").toBe(true);
  });

  it("fails closed before the series and after the last published quarter — never forecasts", () => {
    expect(() => quarterAtOrBefore(rules, "1999-12-31")).toThrow(CpiRangeError);
    expect(() => quarterAtOrBefore(rules, "2099-01-01")).toThrow(CpiRangeError);
  });
});

describe("computeRealIncome", () => {
  it("reproduces the index ratio exactly from the pack values", () => {
    const result = computeRealIncome(rules, "100000", first.date, last.date);
    const expected = new Dec(last.index).div(new Dec(first.index));
    expect(result.factor).toBe(expected.toFixed(8));
    expect(result.neededSalary).toBe(
      new Dec("100000").times(expected).toDecimalPlaces(2, Dec.ROUND_HALF_UP).toFixed(2),
    );
  });

  it("same-quarter comparison is the identity", () => {
    const result = computeRealIncome(rules, "90000", last.date, last.date);
    expect(result.factor).toBe(new Dec(1).toFixed(8));
    expect(result.neededSalary).toBe("90000.00");
    expect(result.effectiveValue).toBe("90000.00");
    expect(result.shortfall).toBe("0.00");
  });

  it("needed and effective are reciprocal directions of the same factor", () => {
    const result = computeRealIncome(rules, "120000", "2021-01-15", last.date);
    const factor = new Dec(result.factor);
    const roundTrip = new Dec(result.effectiveValue).times(factor);
    // effective × factor ≈ salary within rounding of the 2dp intermediate
    expect(roundTrip.minus(new Dec("120000")).abs().lessThan(new Dec("0.02"))).toBe(true);
    expect(result.steps.length).toBeGreaterThan(10);
    expect(result.steps[0]?.quarterDate).toBe(result.fromQuarter.date);
    expect(result.steps[result.steps.length - 1]?.quarterDate).toBe(result.toQuarter.date);
  });

  it("rejects reversed windows and non-positive salaries", () => {
    expect(() => computeRealIncome(rules, "100000", last.date, first.date)).toThrow(CpiRangeError);
    expect(() => computeRealIncome(rules, "0", first.date, last.date)).toThrow(CpiRangeError);
  });
});


describe("inflation month selection", () => {
  it("uses the same quarter and amount for blank and explicit latest comparison", () => {
    const latest = last.date.slice(0, 7);
    const blank = computeRealIncomeForMonths(rules, "100000", "2025-09", "");
    const explicit = computeRealIncomeForMonths(rules, "100000", "2025-09", latest);
    expect(explicit).toEqual(blank);
    expect(blank.fromQuarter.date).toBe("2025-09-30");
    expect(blank.toQuarter).toEqual(last);
    expect(computeRealIncomeForMonths(rules, "100000", "2025-09", "2026-06").neededSalary)
      .toBe("102586.98");
  });

  it("uses all months in the calendar quarter and exposes both months at the edges", () => {
    const tiny = { ...rules, quarters: [{ date: "2025-03-31", index: "100" }, { date: "2025-06-30", index: "101" }] };
    expect(quarterMonthBounds(tiny)).toEqual({ min: "2025-01", max: "2025-06" });
    const result = computeRealIncomeForMonths(tiny, "100000", "2025-01", "2025-04");
    expect(result.fromQuarter.date).toBe("2025-03-31");
    expect(result.toQuarter.date).toBe("2025-06-30");
  });

  it("rejects missing, malformed and reversed months instead of substituting another quarter", () => {
    expect(() => computeRealIncomeForMonths(rules, "100000", "2025-09", "2099-01")).toThrow(CpiRangeError);
    expect(() => computeRealIncomeForMonths(rules, "100000", "2025-13", "")).toThrow(CpiRangeError);
    expect(() => computeRealIncomeForMonths(rules, "100000", "2025-09", "2025-07")).toThrow(CpiRangeError);
  });

  it("aligns CPI and WPI by quarter even though their source days differ", () => {
    const cpi = computeRealIncomeForMonths(rules, "100000", "2025-09", "2026-06");
    const wpi = computeRealIncomeForSameQuarters(wpiPack.rules, "100000", cpi);
    expect(cpi.toQuarter.date).toBe("2026-06-30");
    expect(wpi.fromQuarter.date).toBe("2025-09-01");
    expect(wpi.toQuarter.date).toBe("2026-06-01");
    expect(wpi.neededSalary).toBe("101831.96");
  });

  it("does not reuse an older wage observation when either CPI endpoint is missing", () => {
    const cpi = computeRealIncomeForMonths(rules, "100000", "2025-09", "2026-06");
    for (const month of ["2025-09", "2026-06"]) {
      const shorter = { ...wpiPack.rules, quarters: wpiPack.rules.quarters.filter((entry) => !entry.date.startsWith(month)) };
      expect(() => computeRealIncomeForSameQuarters(shorter, "100000", cpi)).toThrow(CpiRangeError);
    }
  });
});
