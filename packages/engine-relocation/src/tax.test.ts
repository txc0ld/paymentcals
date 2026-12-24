import { describe, expect, it } from "vitest";
import { destinationPacks, type DestinationRules } from "@paymentcalcs/rules-relocation";
import { FULL_YEAR, NO_ABROAD_INCOME, NO_INCOME, destinationTax, nonResidentTax, nswLandTax, num, residentTax } from "./index";
import { auRules } from "./test-rules";

const place = (code: string): DestinationRules => destinationPacks.find((pack) => pack.rules.code === code)!.rules;
/** Tax in local currency: an exchange rate of 1 keeps the published figures. */
const local = { regime: null, remittedShare: num("0.25"), exchangeRate: num("1"), financialWealth: num("0") };
/** Published examples leave out deductions for compulsory contributions. */
const withoutContributions = (rules: DestinationRules): DestinationRules => ({
  ...rules,
  socialContributions: { ...rules.socialContributions, items: [] },
});
const wageTax = (code: string, wages: string): string =>
  destinationTax(withoutContributions(place(code)), [{ ...NO_ABROAD_INCOME, wages: num(wages) }], local).incomeTax.toFixed(2);

describe("Australian resident tax", () => {
  it("adds tax, levy and offsets for a 2027-28 wage", () => {
    const result = residentTax({ ...NO_INCOME, wages: num("101000") }, auRules, FULL_YEAR);
    // 100,000 after the $1,000 deduction: 3,752 + 30% of 55,000, plus 2%, less $250.
    expect(result.taxableIncome.toString()).toBe("100000");
    expect(result.incomeTax.toString()).toBe("20252");
    expect(result.total.toString()).toBe("22002");
  });

  it("uses 15% in the second band for 2026-27 and no work offset", () => {
    const result = residentTax({ ...NO_INCOME, wages: num("136000") }, auRules, { ...FULL_YEAR, from2027: false, trustMinimum: false });
    expect(result.incomeTax.toString()).toBe("31020");
    expect(result.offsets.toString()).toBe("0");
  });

  it("refunds franking credits above the tax due", () => {
    const result = residentTax({ ...NO_INCOME, frankedDividends: num("7000") }, auRules, FULL_YEAR);
    expect(result.frankingCredits.toString()).toBe("3000");
    expect(result.total.toString()).toBe("-2800");
  });

  it("tops trust income up to 30% from July 2028", () => {
    const low = residentTax({ ...NO_INCOME, trustDistribution: num("100000") }, auRules, FULL_YEAR);
    expect(low.incomeTax.plus(low.trustMinimumTax).toString()).toBe("30000");
    const high = residentTax({ ...NO_INCOME, wages: num("400000"), trustDistribution: num("100000") }, auRules, FULL_YEAR);
    expect(high.trustMinimumTax.toString()).toBe("0");
  });
});

describe("Australian tax after leaving", () => {
  const caps = { dividend: num("0.15"), interest: num("0.10") };
  it("withholds on unfranked dividends and interest, and taxes rent from the first dollar", () => {
    const income = { ...NO_INCOME, frankedDividends: num("9000"), unfrankedDividends: num("1000"), interest: num("1000"), rent: num("10000") };
    const treaty = nonResidentTax(income, auRules.departure, caps);
    expect(treaty.dividendWithholding.toString()).toBe("150");
    expect(treaty.interestWithholding.toString()).toBe("100");
    expect(treaty.assessed.toString()).toBe("3000");
    const none = nonResidentTax(income, auRules.departure, { dividend: null, interest: null });
    expect(none.dividendWithholding.toString()).toBe("300");
  });

  it("never lifts a domestic rate to a higher treaty cap", () => {
    const income = { ...NO_INCOME, interest: num("1000") };
    expect(nonResidentTax(income, auRules.departure, { dividend: null, interest: num("0.15") }).total.toString()).toBe("100");
  });

  it.each([
    ["at the threshold", "1075000", "0"],
    ["above it", "2385000", "21060"],
    ["above the premium threshold", "7571000", "108036"],
  ])("NSW land tax %s", (_label, land, tax) => {
    expect(nswLandTax(num(land), auRules.departure, false).toString()).toBe(tax);
  });
  it("adds the 5% surcharge for foreign owners from the first dollar", () => {
    expect(nswLandTax(num("1000000"), auRules.departure, true).toString()).toBe("50000");
  });
});

describe("tax abroad against published results", () => {
  it("Hong Kong: Inland Revenue Department 2026/27 examples", () => {
    expect(wageTax("hk", "380000")).toBe("21950.00");
    expect(wageTax("hk", "5090000")).toBe("764400.00");
  });
  it("Singapore: tax at the published band ends", () => {
    expect(wageTax("sg", "201000")).toBe("21150.00");
    expect(wageTax("sg", "1001000")).toBe("199150.00");
  });
  it("United Kingdom: personal allowance is gone by 125,140", () => {
    expect(wageTax("gb", "50270")).toBe("7540.00");
    expect(wageTax("gb", "125140")).toBe("42516.00");
    expect(wageTax("gb", "225140")).toBe("87516.00");
  });
  it("Ireland: Budget 2027 book, single worker on 125,000, all deductions", () => {
    const total = destinationTax(place("ie"), [{ ...NO_ABROAD_INCOME, wages: num("125000") }], local).total;
    expect(total.minus("47949").abs().lessThan(2), total.toFixed(2)).toBe(true);
  });
  it("Switzerland: top federal rate is a flat 11.5%", () => {
    const layer = place("ch").incomeTax.layers[0]!;
    const only = { ...place("ch"), incomeTax: { ...place("ch").incomeTax, layers: [layer] }, socialContributions: { ...place("ch").socialContributions, items: [] } };
    const tax = destinationTax(only, [{ ...NO_ABROAD_INCOME, wages: num("793900") }], local).incomeTax;
    expect(tax.div(793900).toFixed(4)).toBe("0.1150");
  });
  it("places with no income tax charge none", () => {
    for (const code of ["ae", "sa", "qa", "bh", "mc", "bs", "bm", "ky"]) expect(wageTax(code, "500000"), code).toBe("0.00");
  });
});

describe("treatments of foreign income", () => {
  const investor = { ...NO_ABROAD_INCOME, dividends: num("10000"), interest: num("10000") };
  it("taxes only what is brought in, where that is the rule", () => {
    const all = destinationTax(place("mu"), [{ ...investor, wages: num("5000000") }], { ...local, remittedShare: num("1") }).incomeTax;
    const none = destinationTax(place("mu"), [{ ...investor, wages: num("5000000") }], { ...local, remittedShare: num("0") }).incomeTax;
    expect(all.greaterThan(none)).toBe(true);
    expect(none.toFixed(2)).toBe(wageTax("mu", "5000000"));
  });

  it("New Zealand: a deemed 5% return replaces dividends above the cost threshold", () => {
    const shares = { ...NO_ABROAD_INCOME, dividends: num("2000"), offshoreDividends: num("2000") };
    const tax = (cost: string) =>
      destinationTax(place("nz"), [{ ...shares, wages: num("200000"), offshoreShares: { value: num("100000"), cost: num(cost) } }], local).incomeTax;
    // 5% of 100,000 is 5,000 at 39%, against 2,000 of dividends at 39%.
    expect(tax("60000").minus(tax("50000")).toFixed(2)).toBe("1170.00");
  });

  it("credits Australian tax only up to the local tax on that income", () => {
    const person = { ...NO_ABROAD_INCOME, wages: num("100000"), rent: num("10000") };
    const small = destinationTax(place("gb"), [{ ...person, australianTax: num("1000") }], local);
    const large = destinationTax(place("gb"), [{ ...person, australianTax: num("9000") }], local);
    expect(small.foreignTaxCredit.toString()).toBe("1000");
    // 10,000 more at 100,000 also removes 5,000 of allowance: 40% of 15,000.
    expect(large.foreignTaxCredit.toString()).toBe("6000");
  });

  it("lets a couple use the lower of joint and separate tax", () => {
    const one = { ...NO_ABROAD_INCOME, wages: num("400000") };
    const joint = destinationTax(place("us-fl"), [one, NO_ABROAD_INCOME], local).incomeTax;
    const single = destinationTax(place("us-fl"), [one], local).incomeTax;
    expect(joint.lessThan(single)).toBe(true);
  });

  it("charges a fixed yearly regime tax once, plus the extra adult", () => {
    const italy = place("it");
    const regime = italy.regimes.find((entry) => entry.id === "new-resident-flat-tax")!;
    const result = destinationTax(italy, [investor, NO_ABROAD_INCOME], { ...local, regime });
    expect(result.regimeCharge.toString()).toBe("350000");
    expect(result.incomeTax.toString()).toBe("0");
  });

  it("never returns a negative total for ordinary income", () => {
    for (const pack of destinationPacks) {
      for (const wages of ["0", "20000", "150000", "2000000"]) {
        const result = destinationTax(pack.rules, [{ ...investor, wages: num(wages), rent: num("5000"), gains: num("30000") }], local);
        expect(result.total.isNegative(), `${pack.rules.code} ${wages}`).toBe(false);
      }
    }
  });
});
