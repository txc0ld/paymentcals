import { Dec } from "@paymentcalcs/calculation-core";
import type { DepartureRules } from "@paymentcalcs/rules-au";
import { ONE, ZERO, bracketTax, max, min, num, positive, type D, type RateBand } from "./math";

/**
 * Capital gains rules for individuals across the 1 July 2027 change.
 *
 * A gain on an asset held over that date is split. The part up to 30 June 2027
 * ("earlier") keeps the 50% discount. The part after it ("later") is measured
 * from an indexed cost base and faces the 30% minimum tax.
 */

export interface SplitGain {
  /** Gain or loss up to 30 June 2027, before the discount. */
  earlier: D;
  /** Gain or loss after 1 July 2027, after indexation. */
  later: D;
  /** Share of the earlier gain the discount removes, 0 to 0.5. */
  discount: D;
}

/** CPI factor rounded to three decimals, as s 960-275 requires. */
export function indexationFactor(cpiAtSale: D, cpiAtStart: D, decimals = 3): D {
  return cpiAtSale.div(cpiAtStart).toDecimalPlaces(decimals, Dec.ROUND_HALF_UP) as D;
}

/**
 * Indexation counts only the days spent as an Australian resident since
 * 1 July 2027 (or purchase, if later).
 */
export function residentIndexationFactor(factor: D, residentShare: D): D {
  return ONE.plus(factor.minus(ONE).times(residentShare)) as D;
}

/** Later slice: an indexed cost base reduces a gain but never makes a loss. */
export function laterGain(proceeds: D, baseAtReform: D, factor: D): D {
  const indexed = baseAtReform.times(factor) as D;
  if (proceeds.greaterThan(indexed)) return proceeds.minus(indexed) as D;
  if (proceeds.lessThan(baseAtReform)) return proceeds.minus(baseAtReform) as D;
  return ZERO;
}

/**
 * Discount for someone who was a resident for part of the time they held the
 * asset (s 115-115, testing period starting after 8 May 2012).
 */
export function residentDiscount(discountRate: D, residentShare: D): D {
  return discountRate.times(max(ZERO, min(ONE, residentShare))) as D;
}

export interface StatutoryApportionmentInput {
  /** First element of the cost base (what was paid). */
  purchase: D;
  /** Fourth element (improvements) in the cost base at 30 June 2027. */
  improvementsAtReform: D;
  /** Improvements still in the cost base at sale, whenever made. */
  improvementsAtSale: D;
  proceeds: D;
  /** Both counts include the purchase day and the final day. */
  daysHeld: number;
  daysToReform: number;
}

/**
 * Value just before 1 July 2027 under s 6 of the Income Tax Assessment
 * (Methods for Apportioning Capital Gains and Capital Losses) Determination
 * 2026: growth is spread evenly over the days held. Not for listed shares.
 */
export function statutoryReformValue(input: StatutoryApportionmentInput): D {
  const purchase = max(ONE, input.purchase);
  const growth = input.proceeds.minus(input.improvementsAtSale).div(purchase);
  if (growth.lessThanOrEqualTo(0)) return input.improvementsAtReform;
  const share = num(input.daysToReform).div(input.daysHeld);
  return purchase.times(growth.pow(share)).plus(input.improvementsAtReform) as D;
}

export interface NetGains {
  /** Earlier gains left after losses and the discount. Added to income. */
  discounted: D;
  /** Later gains left after losses. Added to income; the minimum tax base. */
  later: D;
}

/**
 * Loss order in s 102-5: losses come off earlier gains first, then later
 * gains, and only then does the discount apply.
 */
export function netGains(gains: readonly SplitGain[]): NetGains {
  let losses = ZERO;
  for (const gain of gains) {
    if (gain.earlier.isNegative()) losses = losses.minus(gain.earlier) as D;
    if (gain.later.isNegative()) losses = losses.minus(gain.later) as D;
  }
  const earlierTotal = gains.reduce<D>((total, gain) => total.plus(positive(gain.earlier)) as D, ZERO);
  const laterTotal = gains.reduce<D>((total, gain) => total.plus(positive(gain.later)) as D, ZERO);
  const usedEarlier = min(losses, earlierTotal);
  const keep = earlierTotal.isZero() ? ZERO : (earlierTotal.minus(usedEarlier).div(earlierTotal) as D);
  const discounted = gains.reduce<D>(
    (total, gain) =>
      total.plus(positive(gain.earlier).times(keep).times(ONE.minus(gain.discount))) as D,
    ZERO,
  );
  return { discounted, later: positive(laterTotal.minus(losses.minus(usedEarlier)) as D) };
}

/**
 * Top-up that brings tax on later gains to 30% (Division 119 ITAA 1997,
 * s 12AA Income Tax Rates Act 1986). Compares basic tax only, before offsets.
 */
export function minimumTaxTopUp(
  taxableIncome: D,
  laterGains: D,
  brackets: readonly RateBand[],
  rules: Pick<DepartureRules["capitalGains"], "minimumTaxRate">,
): D {
  if (laterGains.lessThanOrEqualTo(0)) return ZERO;
  const included = bracketTax(taxableIncome, brackets).minus(
    bracketTax(positive(taxableIncome.minus(laterGains) as D), brackets),
  );
  return positive(num(rules.minimumTaxRate).times(laterGains).minus(included).floor() as D);
}
