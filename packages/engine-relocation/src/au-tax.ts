import type { DepartureRules, IncomeTaxRules, MedicareRules } from "@paymentcalcs/rules-au";
import { minimumTaxTopUp, netGains, type SplitGain } from "./cgt";
import { ONE, ZERO, bracketTax, min, num, positive, type D, type RateBand } from "./math";

export interface AuRules {
  /** 2026-27 resident scale and the low income offset. */
  incomeTax: IncomeTaxRules;
  medicare: MedicareRules;
  departure: DepartureRules;
}

/** One person's yearly income. Dollar amounts, before tax. */
export interface PersonIncome {
  wages: D;
  frankedDividends: D;
  unfrankedDividends: D;
  foreignDividends: D;
  interest: D;
  rent: D;
  trustDistribution: D;
  gains: readonly SplitGain[];
  /** Gains on revenue account: taxed in full, with no discount. */
  tradingGains: D;
}

export const NO_INCOME: PersonIncome = {
  wages: ZERO,
  frankedDividends: ZERO,
  unfrankedDividends: ZERO,
  foreignDividends: ZERO,
  interest: ZERO,
  rent: ZERO,
  trustDistribution: ZERO,
  gains: [],
  tradingGains: ZERO,
};

export interface ResidentTaxOptions {
  /** false = the 2026-27 income year. */
  from2027: boolean;
  /** The 30% trust minimum applies from 1 July 2028. */
  trustMinimum: boolean;
  /** 12 = resident all year. The month of departure counts. */
  monthsResident: number;
}

export const FULL_YEAR: ResidentTaxOptions = { from2027: true, trustMinimum: true, monthsResident: 12 };

export interface ResidentTaxResult {
  /** Payable after offsets and refundable franking credits; can be negative. */
  total: D;
  taxableIncome: D;
  incomeTax: D;
  minimumTax: D;
  trustMinimumTax: D;
  medicare: D;
  offsets: D;
  frankingCredits: D;
}

const partYearScales = new WeakMap<readonly RateBand[], Map<string, RateBand[]>>();

/** Resident scale with the tax-free threshold for a part-year resident. */
export function partYearScale(scale: readonly RateBand[], threshold: D): readonly RateBand[] {
  const key = threshold.toFixed(2);
  let cache = partYearScales.get(scale);
  if (!cache) partYearScales.set(scale, (cache = new Map()));
  let adjusted = cache.get(key);
  if (!adjusted) {
    adjusted = scale.map((band, index) =>
      index === 0 ? { ...band, upTo: key } : index === 1 ? { ...band, over: key } : band,
    );
    cache.set(key, adjusted);
  }
  return adjusted;
}

export function partYearThreshold(monthsResident: number, rules: DepartureRules): D {
  const { base, fullYearExtra } = rules.partYearThreshold;
  return num(base).plus(num(fullYearExtra).times(monthsResident).div(12)) as D;
}

function lowIncomeOffset(taxableIncome: D, rules: IncomeTaxRules): D {
  if (!rules.lito) return ZERO;
  const { maxOffset, taper1, taper2 } = rules.lito;
  if (taxableIncome.greaterThan(num(taper2.upTo))) return ZERO;
  if (taxableIncome.greaterThan(num(taper2.over))) {
    return positive(
      num(taper2.startingOffset).minus(
        taxableIncome.minus(num(taper2.over)).times(num(taper2.reductionPerDollar)),
      ) as D,
    );
  }
  return positive(
    num(maxOffset).minus(positive(taxableIncome.minus(num(taper1.over)) as D).times(num(taper1.reductionPerDollar))) as D,
  );
}

export function residentTax(income: PersonIncome, rules: AuRules, options: ResidentTaxOptions): ResidentTaxResult {
  const { departure } = rules;
  const fullScale = options.from2027 ? departure.residentFrom2027 : (rules.incomeTax.resident ?? departure.residentFrom2027);
  const scale =
    options.monthsResident >= 12 ? fullScale : partYearScale(fullScale, partYearThreshold(options.monthsResident, departure));

  const companyRate = num(departure.companyTaxRateForFranking);
  const frankingCredits = income.frankedDividends.times(companyRate).div(ONE.minus(companyRate)) as D;
  const labour = positive(income.wages.minus(min(num(departure.workDeductionMaximum), income.wages)) as D);
  const gains = netGains(income.gains);
  const beforeGains = positive(
    labour
      .plus(income.frankedDividends)
      .plus(frankingCredits)
      .plus(income.unfrankedDividends)
      .plus(income.foreignDividends)
      .plus(income.interest)
      .plus(income.rent)
      .plus(income.trustDistribution)
      .plus(income.tradingGains) as D,
  );
  const taxableIncome = beforeGains.plus(gains.discounted).plus(gains.later) as D;

  const incomeTax = bracketTax(taxableIncome, scale);
  const minimumTax = options.from2027 ? minimumTaxTopUp(taxableIncome, gains.later, scale, departure.capitalGains) : ZERO;
  let trustMinimumTax = ZERO;
  if (options.trustMinimum && income.trustDistribution.greaterThan(0)) {
    const included = incomeTax.minus(bracketTax(positive(taxableIncome.minus(income.trustDistribution) as D), scale));
    trustMinimumTax = positive(
      income.trustDistribution.times(num(departure.capitalGains.minimumTaxRate)).minus(included) as D,
    );
  }
  const workOffset = options.from2027 ? min(num(departure.workOffset.maximum), bracketTax(labour, scale)) : ZERO;
  const offsets = min(incomeTax.plus(minimumTax) as D, lowIncomeOffset(taxableIncome, rules.incomeTax).plus(workOffset) as D);
  const medicare = taxableIncome
    .times(num(rules.medicare.levyRate ?? "0.02"))
    .times(options.monthsResident)
    .div(12) as D;
  return {
    total: incomeTax.plus(minimumTax).plus(trustMinimumTax).minus(offsets).plus(medicare).minus(frankingCredits) as D,
    taxableIncome,
    incomeTax,
    minimumTax,
    trustMinimumTax,
    medicare,
    offsets,
    frankingCredits,
  };
}

export interface TreatyCaps {
  /** Treaty limit on unfranked dividends; null = domestic 30%. */
  dividend: D | null;
  interest: D | null;
}

export interface NonResidentTaxResult {
  dividendWithholding: D;
  interestWithholding: D;
  /** Rent, trust distributions and taxable gains at foreign resident rates. */
  assessed: D;
  total: D;
}

/** Australian tax a departed resident still pays on Australian income. */
export function nonResidentTax(income: PersonIncome, rules: DepartureRules, treaty: TreatyCaps): NonResidentTaxResult {
  const dividendRate = num(rules.withholding.unfrankedDividend);
  const interestRate = num(rules.withholding.interest);
  const dividendWithholding = income.unfrankedDividends.times(
    treaty.dividend === null ? dividendRate : min(dividendRate, treaty.dividend),
  ) as D;
  const interestWithholding = income.interest.times(
    treaty.interest === null ? interestRate : min(interestRate, treaty.interest),
  ) as D;
  const gains = netGains(income.gains);
  const assessed = bracketTax(
    positive(income.rent.plus(income.trustDistribution).plus(gains.discounted).plus(gains.later) as D),
    rules.foreignResident,
  );
  return {
    dividendWithholding,
    interestWithholding,
    assessed,
    total: dividendWithholding.plus(interestWithholding).plus(assessed) as D,
  };
}

/** NSW land tax on one owner's land. Thresholds are fixed dollar amounts. */
export function nswLandTax(landValue: D, rules: DepartureRules, foreignOwner: boolean): D {
  const land = rules.landTaxNsw;
  let tax = ZERO;
  if (landValue.greaterThan(num(land.premiumThreshold))) {
    tax = num(land.premiumBaseAmount).plus(
      landValue.minus(num(land.premiumThreshold)).times(num(land.premiumRate)),
    ) as D;
  } else if (landValue.greaterThan(num(land.threshold))) {
    tax = num(land.baseAmount).plus(landValue.minus(num(land.threshold)).times(num(land.rate))) as D;
  }
  return foreignOwner ? (tax.plus(landValue.times(num(land.foreignOwnerSurchargeRate))) as D) : tax;
}
