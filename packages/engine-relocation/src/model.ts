import {
  type CrossCountryRules,
  type DestinationRules,
  type NewcomerRegime,
  type ResidencyRoute,
} from "@paymentcalcs/rules-relocation";
import {
  nonResidentTax,
  nswLandTax,
  residentTax,
  type AuRules,
  type PersonIncome,
  type ResidentTaxOptions,
  type TreatyCaps,
} from "./au-tax";
import { indexationFactor, laterGain, residentDiscount, residentIndexationFactor, type SplitGain } from "./cgt";
import { destinationTax, type AbroadIncome, type DestinationTaxResult } from "./destination-tax";
import type { RelocationInput } from "./input";
import { ONE, ZERO, min, num, positive, sum, type D } from "./math";
import { formatMonth, monthIndex, monthsIntoIncomeYear, parseMonth, quarterIndex } from "./months";

/**
 * E25 relocation model.
 *
 * Two households start on the departure date with the same assets. One stays in
 * Sydney, one leaves. Both are followed year by year to the same closing date
 * and closed out the same way, and the result is the difference in net wealth.
 * Everything after departure is measured in today's dollars; tax on gains is
 * still worked out on nominal cost bases, as the law does.
 */

export interface ModelRules {
  au: AuRules;
  destination: DestinationRules;
  crossCountry: CrossCountryRules;
}

export class RelocationRuleError extends Error {
  readonly code = "PC-RULE-0004";
}
export class RelocationReconciliationError extends Error {
  readonly code = "PC-RECON-0001";
}

/** Differences between leaving and staying. They add up to `net` exactly. */
export interface Components {
  exitTax: D;
  propertySellingCosts: D;
  setupCosts: D;
  workIncome: D;
  investmentIncome: D;
  yearlyTax: D;
  livingCosts: D;
  lockedCapital: D;
  assetGrowth: D;
  closingTax: D;
  closingSellingCosts: D;
}

export interface YearRow {
  year: number;
  /** Month the year ends. */
  endsIn: string;
  regime: string | null;
  stayTax: D;
  destinationTax: D;
  australianTax: D;
  landTax: D;
  workIncome: D;
  investmentIncome: D;
  livingCosts: D;
  lockedCapital: D;
  taxSaved: D;
  /** Yearly cash difference, before asset growth. */
  benefit: D;
  assetGrowth: D;
  /** Net wealth difference if both households closed out at this point. */
  position: D;
}

export interface ExitItem {
  id: "australianShares" | "internationalShares" | "company" | "trust" | "home" | "investmentProperty";
  treatment:
    | "sold"
    | "deemed-sale"
    | "deferred"
    | "kept"
    | "exempt-sale"
    | "rented-out"
    | "trust-moved"
    | "temporary-resident";
  value: D;
  earlierGain: D;
  laterGain: D;
  tax: D;
  sellingCosts: D;
}

export interface LivingYear {
  housing: D;
  spending: D;
  school: D;
  university: D;
}

/** Tax and costs when both households sell up. */
export interface Closing {
  stayTax: D;
  leaveAustralianTax: D;
  leaveDestinationTax: D;
  staySellingCosts: D;
  leaveSellingCosts: D;
  /** 15% held back at settlement when a foreign resident sells property. */
  withheldAtSettlement: D;
}

export interface RelocationResult {
  net: D;
  components: Components;
  upfrontCost: D;
  averageBenefit: D;
  firstYear: YearRow;
  years: YearRow[];
  /** First year after which leaving stays ahead; null = not within the period. */
  breakEvenYear: number | null;
  exitItems: ExitItem[];
  exitTax: D;
  closing: Closing;
  firstYearDestinationTax: DestinationTaxResult;
  living: { stay: LivingYear; leave: LivingYear; rentUsed: D | null; schoolFeeUsed: D };
  setup: { routeFees: D; relocation: D; capital: D };
  stayWealth: D;
  leaveWealth: D;
  startingWealth: D;
  taxSavedFirstYear: D;
  flags: ModelFlag[];
  /**
   * Extra Australian tax if the home's gain up to 30 June 2027 lost its
   * exemption. null = not at risk under this plan.
   */
  homeTaxAtRisk: D | null;
  route: ResidencyRoute;
  regime: NewcomerRegime | null;
}

export type ModelFlag =
  | "living-costs-missing"
  | "school-fee-missing"
  | "no-local-work"
  | "capital-exceeds-assets"
  | "borrowed-to-fund-move"
  | "borrowed-during-stay"
  | "income-below-route-minimum"
  | "home-kept-over-reform"
  | "home-over-six-years"
  | "home-sold-abroad"
  | "deferral-all-or-nothing"
  | "deferred-years-treaty"
  | "company-worth-checking"
  | "us-fund-rules"
  | "trading-abroad"
  | "exit-tax-abroad"
  | "land-tax-surcharge"
  | "australian-property-abroad-tax"
  | "trust-reporting";

/** A holding followed through the years, in today's dollars. */
interface Pool {
  value: D;
  /** Gain up to 30 June 2027, nominal dollars, before the discount. */
  earlierNominal: D;
  /** Indexed cost base from 1 July 2027, today's dollars. */
  laterIndexedBase: D;
  /** The same base without indexation, nominal dollars. */
  laterNominalBase: D;
  growth: D;
  yield: D;
  frankedShare: D;
  australian: boolean;
  /** Fixed yearly dividend instead of a yield (private company). */
  fixedDividend: D | null;
  realises: boolean;
}

interface Timeline {
  asOf: number;
  departure: number;
  reform: number;
  cpi: D;
  /** Price level at a month against the as-of month. */
  priceAt(month: number): D;
}

function timelineFor(input: RelocationInput, rules: AuRules): Timeline {
  const cpi = num(input.assumptions.cpi);
  const asOf = monthIndex(parseMonth(input.asOf));
  const cache = new Map<number, D>();
  const reform = monthIndex(parseMonth(rules.departure.capitalGains.reformDate.slice(0, 7)));
  return {
    asOf,
    departure: monthIndex(parseMonth(input.departure)),
    reform,
    cpi,
    priceAt(month) {
      let level = cache.get(month);
      if (!level) cache.set(month, (level = compound(cpi, month - asOf)));
      return level;
    },
  };
}

/** Growth over whole months at a yearly rate. */
function compound(yearly: D, months: number): D {
  if (months === 0) return ONE;
  return ONE.plus(yearly).pow(num(months).div(12)) as D;
}

interface HoldingAtDeparture {
  /** Nominal value on the departure date. */
  value: D;
  /** Nominal gain up to 30 June 2027 (or departure, if earlier). */
  earlier: D;
  /** Nominal later base; what was paid, for holdings bought after the change. */
  laterBase: D;
  boughtMonth: number;
  /** Nominal value on 30 June 2027, entered or estimated. */
  reformValue: D;
}

function holdingAtDeparture(
  holding: { value: string; costBase: string; yearBought: number; value2027: string | null },
  growth: D,
  time: Timeline,
): HoldingAtDeparture {
  const today = num(holding.value);
  const cost = num(holding.costBase);
  const boughtMonth = holding.yearBought * 12;
  const value = today.times(compound(growth, time.departure - time.asOf)) as D;
  // The change bites on the last day of the month before July 2027.
  const reformValue =
    holding.value2027 !== null ? num(holding.value2027) : (today.times(compound(growth, time.reform - 1 - time.asOf)) as D);
  if (boughtMonth >= time.reform) {
    return { value, earlier: ZERO, laterBase: cost, boughtMonth, reformValue };
  }
  return { value, earlier: reformValue.minus(cost) as D, laterBase: reformValue, boughtMonth, reformValue };
}

const heldLongEnough = (bought: number, sold: number, minimumMonths: number): boolean => sold - bought >= minimumMonths;

/** Nominal gain with no discount, split or indexation. */
const plainGain = (holding: HoldingAtDeparture): D =>
  holding.value.minus(holding.laterBase).plus(holding.earlier) as D;

/** Gain realised on the departure date by someone who is still a resident. */
function gainAtDeparture(holding: HoldingAtDeparture, sellingCosts: D, time: Timeline, rules: AuRules): SplitGain {
  const { capitalGains } = rules.departure;
  const eligible = heldLongEnough(holding.boughtMonth, time.departure, capitalGains.minimumMonthsHeld);
  const discount = eligible ? num(capitalGains.discountRate) : ZERO;
  const proceeds = holding.value.minus(sellingCosts) as D;
  if (time.departure < time.reform) {
    const cost = holding.laterBase.minus(holding.earlier) as D;
    return { earlier: proceeds.minus(cost) as D, later: ZERO, discount };
  }
  const start = Math.max(time.reform, holding.boughtMonth);
  const quarters = quarterIndex(time.departure) - quarterIndex(start);
  const factor = eligible
    ? indexationFactor(compound(time.cpi, quarters * 3), ONE, capitalGains.indexFactorDecimals)
    : ONE;
  return { earlier: holding.earlier, later: laterGain(proceeds, holding.laterBase, factor), discount };
}

function poolFrom(
  holding: HoldingAtDeparture,
  time: Timeline,
  config: Pick<Pool, "yield" | "frankedShare" | "australian" | "fixedDividend" | "realises"> & { growth: D },
): Pool {
  const price = time.priceAt(time.departure);
  const baseMonth = Math.max(time.reform, holding.boughtMonth);
  return {
    ...config,
    value: holding.value.div(price) as D,
    earlierNominal: holding.earlier,
    laterIndexedBase: holding.laterBase.div(time.priceAt(baseMonth)) as D,
    laterNominalBase: holding.laterBase,
  };
}

/** The same holding with its cost base reset to today's market value. */
function resetPool(pool: Pool, time: Timeline, month: number, change: Partial<Pool> = {}): Pool {
  const value = change.value ?? pool.value;
  return {
    ...pool,
    ...change,
    earlierNominal: ZERO,
    laterIndexedBase: value,
    laterNominalBase: value.times(time.priceAt(month)) as D,
  };
}

const embeddedGain = (pool: Pool, price: D): D =>
  pool.value.plus(pool.earlierNominal.minus(pool.laterNominalBase).div(price)) as D;

/** Gain on selling the whole pool, resident throughout. Today's dollars. */
function residentGain(pool: Pool, price: D, discount: D): SplitGain {
  const nominalBase = pool.laterNominalBase.div(price) as D;
  const later = pool.value.greaterThan(pool.laterIndexedBase)
    ? (pool.value.minus(pool.laterIndexedBase) as D)
    : pool.value.lessThan(nominalBase)
      ? (pool.value.minus(nominalBase) as D)
      : ZERO;
  return { earlier: pool.earlierNominal.div(price) as D, later, discount };
}

const scaleGain = (gain: SplitGain, factor: D): SplitGain => ({
  earlier: gain.earlier.times(factor) as D,
  later: gain.later.times(factor) as D,
  discount: gain.discount,
});

/** Grows a pool for a year and turns over part of that year's growth. */
function advancePool(pool: Pool, time: Timeline, month: number, realisedShare: D): { pool: Pool; growth: D; sold: D } {
  const inflation = ONE.plus(time.cpi) as D;
  const value = pool.value.times(ONE.plus(pool.growth)).div(inflation) as D;
  const growth = value.minus(pool.value) as D;
  const grown: Pool = { ...pool, value };
  if (!pool.realises || pool.growth.lessThanOrEqualTo(0) || realisedShare.isZero()) return { pool: grown, growth, sold: ZERO };
  const price = time.priceAt(month);
  const gain = embeddedGain(grown, price);
  if (gain.lessThanOrEqualTo(0)) return { pool: grown, growth, sold: ZERO };
  const target = pool.value.times(pool.growth).div(inflation).times(realisedShare) as D;
  return { pool: grown, growth, sold: min(ONE, target.div(gain) as D) };
}

/** After selling `sold` of the pool and buying the same holding back. */
function rebuy(pool: Pool, price: D, sold: D): Pool {
  const kept = ONE.minus(sold) as D;
  return {
    ...pool,
    earlierNominal: pool.earlierNominal.times(kept) as D,
    laterIndexedBase: pool.laterIndexedBase.times(kept).plus(pool.value.times(sold)) as D,
    laterNominalBase: pool.laterNominalBase.times(kept).plus(pool.value.times(sold).times(price)) as D,
  };
}

interface PropertyState {
  value: D;
  /** Holding facts at departure, for the sale at the end. */
  source: HoldingAtDeparture;
}

/**
 * Gain on something held through a period abroad. The earlier part keeps a
 * discount for the resident share of the time to 30 June 2027; the later part is
 * indexed only for resident days since then.
 */
function mixedResidencyGain(
  holding: HoldingAtDeparture,
  proceedsReal: D,
  saleMonth: number,
  time: Timeline,
  rules: AuRules,
): SplitGain {
  const { capitalGains } = rules.departure;
  const price = time.priceAt(saleMonth);
  const laterStart = Math.max(time.reform, holding.boughtMonth);
  const residentLater = Math.max(0, time.departure + 1 - laterStart);
  const heldLater = saleMonth + 1 - laterStart;
  const residentEarlier = Math.min(time.reform, time.departure + 1) - holding.boughtMonth;
  const heldEarlier = time.reform - holding.boughtMonth;
  const factor = residentIndexationFactor(
    price.div(time.priceAt(laterStart)) as D,
    heldLater > 0 ? (num(residentLater).div(heldLater) as D) : ZERO,
  );
  return {
    earlier: holding.earlier.div(price) as D,
    later: laterGain(proceedsReal, holding.laterBase.div(price) as D, factor),
    discount:
      heldEarlier > 0
        ? residentDiscount(num(capitalGains.discountRate), num(Math.max(0, residentEarlier)).div(heldEarlier) as D)
        : ZERO,
  };
}

export function treatyCaps(destination: DestinationRules): TreatyCaps {
  const treaty = destination.treatyWithAustralia;
  if (treaty.status !== "in_force") return { dividend: null, interest: null };
  return {
    dividend: treaty.dividendRate === null ? null : num(treaty.dividendRate),
    interest: treaty.interestRate === null ? null : num(treaty.interestRate),
  };
}

/** Local currency units per Australian dollar. */
export function exchangeRate(currency: string, crossCountry: CrossCountryRules): D {
  const row = crossCountry.exchangeRates.perAud.find((entry) => entry.currency === currency);
  if (!row) throw new RelocationRuleError(`No exchange rate for ${currency}`);
  return num(row.rate);
}

const toAud = (money: { amount: string; currency: string } | null, crossCountry: CrossCountryRules): D =>
  money === null ? ZERO : (num(money.amount).div(exchangeRate(money.currency, crossCountry)) as D);

export const countryOf = (destinationCode: string): string => destinationCode.slice(0, 2).toUpperCase();

export interface RunSettings {
  /** false skips the yearly close-out: faster, but no break-even year. */
  everyYear: boolean;
}

/** For people whose citizenship already lets them live and work there. */
export const RIGHT_TO_LIVE_ROUTE: ResidencyRoute = {
  id: "right-to-live",
  name: "Live and work as a citizen",
  summary: "Your citizenship already carries the right to live and work here, so no visa is needed.",
  localWork: "yes",
  minimumCapital: null,
  governmentFees: null,
  minimumAnnualIncome: null,
  basis: "free_movement",
  leadsToPermanentResidence: "yes",
  openToNewApplicants: true,
  sourceIds: [],
  confidence: "primary",
};

export function runRelocation(
  input: RelocationInput,
  rules: ModelRules,
  settings: RunSettings = { everyYear: true },
): RelocationResult {
  const { au, destination, crossCountry } = rules;
  const { plan, assumptions, holdings, household } = input;
  const route =
    input.routeId === RIGHT_TO_LIVE_ROUTE.id
      ? RIGHT_TO_LIVE_ROUTE
      : destination.routes.find((entry) => entry.id === input.routeId);
  if (!route) throw new RelocationRuleError(`Unknown route ${input.routeId} for ${destination.code}`);
  const regime = input.regimeId === null ? null : (destination.regimes.find((entry) => entry.id === input.regimeId) ?? null);
  const flags = new Set<ModelFlag>();
  const time = timelineFor(input, au);
  const adults = household.adults;
  const inflation = ONE.plus(time.cpi) as D;
  const startPrice = time.priceAt(time.departure);
  const sellingRate = num(assumptions.sellingCostRate);
  const treaty = treatyCaps(destination);
  const fullDiscount = num(au.departure.capitalGains.discountRate);
  const discountAt = (bought: number, month: number): D =>
    heldLongEnough(bought, month, au.departure.capitalGains.minimumMonthsHeld) ? fullDiscount : ZERO;

  // ---- What the household owns on the departure date -------------------------
  const auGrowth = num(assumptions.australianShareGrowth);
  const intlGrowth = num(assumptions.internationalShareGrowth);
  const propertyGrowth = num(assumptions.propertyGrowth);
  const auShares = holdingAtDeparture(holdings.australianShares, auGrowth, time);
  const intlShares = holdingAtDeparture(holdings.internationalShares, intlGrowth, time);
  const company = holdingAtDeparture(holdings.company, auGrowth, time);
  const home = holdingAtDeparture(holdings.home, propertyGrowth, time);
  const investment = holdingAtDeparture(holdings.investmentProperty, propertyGrowth, time);
  const trust = holdingAtDeparture(
    {
      value: holdings.trust.netAssets,
      costBase: positive(num(holdings.trust.netAssets).minus(num(holdings.trust.unrealisedGains)) as D).toFixed(2),
      yearBought: 2000,
      value2027: null,
    },
    auGrowth,
    time,
  );
  const cash = num(holdings.cash);

  const incomes = [num(input.income.person1), num(input.income.person2)].slice(0, adults);
  const canWork = route.localWork !== "no";
  const incomesAbroad = [num(input.income.person1Abroad), num(input.income.person2Abroad)]
    .slice(0, adults)
    .map((amount) => (canWork ? amount : ZERO));
  if (!canWork && sum([num(input.income.person1Abroad), num(input.income.person2Abroad)]).greaterThan(0)) flags.add("no-local-work");
  const shareOf = (person: number): D =>
    adults === 1 ? ONE : input.income.investmentsSplitEqually ? num("0.5") : person === 0 ? ONE : ZERO;
  const people = Array.from({ length: adults }, (_, index) => index);

  const poolConfig = {
    au: {
      growth: auGrowth,
      yield: num(assumptions.australianShareYield),
      frankedShare: num(assumptions.frankedShare),
      australian: true,
      fixedDividend: null,
      realises: true,
    },
    intl: {
      growth: intlGrowth,
      yield: num(assumptions.internationalShareYield),
      frankedShare: ZERO,
      australian: false,
      fixedDividend: null,
      realises: true,
    },
    company: {
      growth: auGrowth,
      yield: ZERO,
      frankedShare: ONE,
      australian: true,
      fixedDividend: num(holdings.company.dividends),
      realises: false,
    },
  };

  /** Dividends, interest, rent and distributions for a year, whole household. */
  interface HouseholdFlows {
    franked: D;
    unfranked: D;
    foreign: D;
    interest: D;
    rent: D;
    trust: D;
  }
  const flowsFor = (pools: Pool[], cashBalance: D, rentedProperty: D): HouseholdFlows => {
    let franked = ZERO;
    let unfranked = ZERO;
    let foreign = ZERO;
    for (const pool of pools) {
      const dividend = pool.fixedDividend ?? (pool.value.times(pool.yield).div(inflation) as D);
      if (!pool.australian) foreign = foreign.plus(dividend) as D;
      else {
        franked = franked.plus(dividend.times(pool.frankedShare)) as D;
        unfranked = unfranked.plus(dividend.times(ONE.minus(pool.frankedShare))) as D;
      }
    }
    return {
      franked,
      unfranked,
      foreign,
      interest: cashBalance.times(num(assumptions.cashRate)).div(inflation) as D,
      rent: rentedProperty.times(num(assumptions.rentalYield)).div(inflation) as D,
      trust: num(holdings.trust.distributions),
    };
  };
  const totalFlows = (flows: HouseholdFlows): D =>
    flows.franked.plus(flows.unfranked).plus(flows.foreign).plus(flows.interest).plus(flows.rent).plus(flows.trust) as D;

  const personIncome = (person: number, wages: D, flows: HouseholdFlows, landTax: D, gains: SplitGain[], trading: D): PersonIncome => {
    const share = shareOf(person);
    return {
      wages,
      frankedDividends: flows.franked.times(share) as D,
      unfrankedDividends: flows.unfranked.times(share) as D,
      foreignDividends: flows.foreign.times(share) as D,
      // Interest paid on a shortfall is a private cost, so it is not deducted.
      interest: positive(flows.interest).times(share) as D,
      rent: positive(flows.rent.minus(landTax) as D).times(share) as D,
      trustDistribution: flows.trust.times(share) as D,
      gains: gains.map((gain) => scaleGain(gain, share)),
      tradingGains: trading.times(share) as D,
    };
  };

  /**
   * Thresholds are legislated in dollars until June 2028 and assumed to follow
   * prices after that, so real incomes are lifted to match before tax.
   */
  const thresholdMonth = monthIndex({ year: 2028, month: 6 });
  const thresholdScale = (month: number): D => time.priceAt(Math.min(month, Math.max(thresholdMonth, time.asOf)));
  const scaled = (income: PersonIncome, scale: D): PersonIncome => ({
    wages: income.wages.times(scale) as D,
    frankedDividends: income.frankedDividends.times(scale) as D,
    unfrankedDividends: income.unfrankedDividends.times(scale) as D,
    foreignDividends: income.foreignDividends.times(scale) as D,
    interest: income.interest.times(scale) as D,
    rent: income.rent.times(scale) as D,
    trustDistribution: income.trustDistribution.times(scale) as D,
    gains: income.gains.map((gain) => scaleGain(gain, scale)),
    tradingGains: income.tradingGains.times(scale) as D,
  });
  const residentTotal = (income: PersonIncome, month: number, options: ResidentTaxOptions): D => {
    const scale = thresholdScale(month);
    return residentTax(scaled(income, scale), au, options).total.div(scale) as D;
  };
  const nonResidentTotal = (income: PersonIncome, month: number): D => {
    const scale = thresholdScale(month);
    return nonResidentTax(scaled(income, scale), au.departure, treaty).total.div(scale) as D;
  };
  const optionsFor = (endsAt: number): ResidentTaxOptions => ({
    from2027: endsAt - 6 >= time.reform,
    trustMinimum: endsAt - 6 >= monthIndex({ year: 2028, month: 7 }),
    monthsResident: 12,
  });

  // ---- Tax and costs on the way out --------------------------------------------
  const temporary = household.temporaryResident;
  const deferring = plan.shares !== "pay";
  const homeCosts = plan.home === "sell" ? (home.value.times(sellingRate) as D) : ZERO;
  const investmentCosts = plan.investmentProperty === "sell" ? (investment.value.times(sellingRate) as D) : ZERO;
  const trading = assumptions.tradingAccount;
  const exitGains: Array<{ id: ExitItem["id"]; gain: SplitGain }> = [];
  const listedGain = (holding: HoldingAtDeparture): SplitGain =>
    trading
      ? { earlier: plainGain(holding), later: ZERO, discount: ZERO }
      : gainAtDeparture(holding, ZERO, time, au);
  if (!deferring && !temporary) {
    if (auShares.value.greaterThan(0)) exitGains.push({ id: "australianShares", gain: listedGain(auShares) });
    if (intlShares.value.greaterThan(0)) exitGains.push({ id: "internationalShares", gain: listedGain(intlShares) });
    if (company.value.greaterThan(0)) exitGains.push({ id: "company", gain: gainAtDeparture(company, ZERO, time, au) });
  }
  if (plan.investmentProperty === "sell" && investment.value.greaterThan(0)) {
    exitGains.push({ id: "investmentProperty", gain: gainAtDeparture(investment, investmentCosts, time, au) });
  }
  if (holdings.trust.plan === "move" && trust.value.greaterThan(0)) {
    exitGains.push({ id: "trust", gain: gainAtDeparture(trust, ZERO, time, au) });
  }

  const departureMonth = parseMonth(input.departure).month;
  const monthsResident = monthsIntoIncomeYear(departureMonth);
  const departureOptions: ResidentTaxOptions = {
    from2027: time.departure >= time.reform,
    trustMinimum: time.departure >= monthIndex({ year: 2028, month: 7 }),
    monthsResident,
  };
  const startPools = [
    poolFrom(auShares, time, poolConfig.au),
    poolFrom(intlShares, time, poolConfig.intl),
    poolFrom(company, time, poolConfig.company),
  ];
  const partYear = num(monthsResident).div(12) as D;
  const beforeFlows = flowsFor(startPools, cash, investment.value.div(startPrice) as D);
  const partFlows: HouseholdFlows = {
    franked: beforeFlows.franked.times(partYear) as D,
    unfranked: beforeFlows.unfranked.times(partYear) as D,
    foreign: beforeFlows.foreign.times(partYear) as D,
    interest: beforeFlows.interest.times(partYear) as D,
    rent: beforeFlows.rent.times(partYear) as D,
    trust: beforeFlows.trust.times(partYear) as D,
  };
  const departureTax = (gains: SplitGain[]): D =>
    sum(
      people.map((person) => {
        // Nominal dollars: the scales for these years are legislated.
        const base = scaled(personIncome(person, incomes[person]!.times(partYear) as D, partFlows, ZERO, [], ZERO), startPrice);
        const share = shareOf(person);
        const withGains: PersonIncome = { ...base, gains: gains.map((gain) => scaleGain(gain, share)) };
        return residentTax(withGains, au, departureOptions).total.minus(residentTax(base, au, departureOptions).total) as D;
      }),
    );
  const exitTaxNominal = positive(departureTax(exitGains.map((entry) => entry.gain)));
  const taxableWeight = (gain: SplitGain): D =>
    positive(gain.earlier.times(ONE.minus(gain.discount)).plus(gain.later) as D);
  const weightTotal = sum(exitGains.map((entry) => taxableWeight(entry.gain)));
  const exitTax = exitTaxNominal.div(startPrice) as D;

  const itemTax = (id: ExitItem["id"]): D => {
    const entry = exitGains.find((item) => item.id === id);
    if (!entry || weightTotal.isZero()) return ZERO;
    return exitTax.times(taxableWeight(entry.gain)).div(weightTotal) as D;
  };
  const itemGain = (id: ExitItem["id"]): SplitGain | undefined => exitGains.find((item) => item.id === id)?.gain;
  const shareTreatment: ExitItem["treatment"] = temporary
    ? "temporary-resident"
    : deferring
      ? "deferred"
      : plan.replaceShares
        ? "sold"
        : "deemed-sale";
  const exitItems: ExitItem[] = (
    [
      ["australianShares", auShares, shareTreatment, ZERO],
      ["internationalShares", intlShares, shareTreatment, ZERO],
      ["company", company, shareTreatment === "sold" ? "deemed-sale" : shareTreatment, ZERO],
      ["home", home, plan.home === "sell" ? "exempt-sale" : "rented-out", homeCosts],
      ["investmentProperty", investment, plan.investmentProperty === "sell" ? "sold" : "kept", investmentCosts],
      ["trust", trust, holdings.trust.plan === "move" ? "trust-moved" : "kept", ZERO],
    ] as Array<[ExitItem["id"], HoldingAtDeparture, ExitItem["treatment"], D]>
  )
    .filter(([, holding]) => holding.value.greaterThan(0))
    .map(([id, holding, treatment, costs]) => ({
      id,
      treatment,
      value: holding.value.div(startPrice) as D,
      earlierGain: (itemGain(id)?.earlier ?? ZERO).div(startPrice) as D,
      laterGain: (itemGain(id)?.later ?? ZERO).div(startPrice) as D,
      tax: itemTax(id),
      sellingCosts: costs.div(startPrice) as D,
    }));

  const routeFees = toAud(route.governmentFees, crossCountry);
  const capital = toAud(route.minimumCapital, crossCountry);
  const relocation = num(input.costs.relocation);
  const setupCosts = routeFees.plus(relocation) as D;
  const propertySellingCosts = homeCosts.plus(investmentCosts).div(startPrice) as D;

  // ---- Starting positions -------------------------------------------------------
  const homeStart = home.value.div(startPrice) as D;
  const investmentStart = investment.value.div(startPrice) as D;
  const stay = {
    pools: startPools,
    cash,
    home: homeStart,
    investment: investmentStart,
  };
  const wealthOf = (state: { pools: Pool[]; cash: D; home: D; investment: D }): D =>
    sum(state.pools.map((pool) => pool.value)).plus(state.cash).plus(state.home).plus(state.investment) as D;
  const startingWealth = wealthOf(stay);

  const departMonth = time.departure;
  const leavePools = startPools.map((pool, index) => {
    if (deferring) return { ...pool, realises: false };
    const isCompany = index === 2;
    return resetPool(pool, time, departMonth, plan.replaceShares && !isCompany ? { australian: false, frankedShare: ZERO } : {});
  });
  const proceeds = (plan.home === "sell" ? homeStart : ZERO).plus(plan.investmentProperty === "sell" ? investmentStart : ZERO);
  const available = cash.plus(proceeds).minus(propertySellingCosts).minus(exitTax).minus(setupCosts) as D;
  let leaveCash = available;
  if (plan.saleProceeds === "invest" && available.greaterThan(cash)) {
    leaveCash = cash;
    leavePools.push(
      resetPool({ ...startPools[1]!, ...poolConfig.intl }, time, departMonth, { value: available.minus(cash) as D }),
    );
  } else if (available.isNegative() && plan.replaceShares) {
    // Shares were just sold, so topping up from them costs no more tax.
    let short = available.negated() as D;
    for (const index of [1, 0]) {
      const pool = leavePools[index]!;
      const used = min(short, pool.value);
      leavePools[index] = resetPool(pool, time, departMonth, { value: pool.value.minus(used) as D });
      short = short.minus(used) as D;
    }
    leaveCash = short.negated() as D;
  }
  if (leaveCash.isNegative()) flags.add("borrowed-to-fund-move");
  const leave = {
    pools: leavePools,
    cash: leaveCash,
    home: plan.home === "sell" ? ZERO : homeStart,
    investment: plan.investmentProperty === "sell" ? ZERO : investmentStart,
  };
  if (capital.greaterThan(sum(leavePools.map((pool) => pool.value)).plus(leaveCash))) flags.add("capital-exceeds-assets");

  // ---- Living costs ---------------------------------------------------------------
  const place = crossCountry.places.find((entry) => entry.code === destination.code);
  const sydney = crossCountry.places.find((entry) => entry.code === "au");
  if (!sydney?.familyRentUsd) throw new RelocationRuleError("Sydney rent benchmark is missing");
  const livingInput = input.living;
  const ownsHome = home.value.greaterThan(0);
  const usdRate = exchangeRate("USD", crossCountry);
  const rentRatio = place?.familyRentUsd ? (num(place.familyRentUsd).div(num(sydney.familyRentUsd)) as D) : null;
  const sydneyEquivalentRent = ownsHome
    ? (num(holdings.home.value).times(num(livingInput.homeRentalYield)) as D)
    : num(livingInput.rentInAustralia);
  const rentUsed: D | null =
    livingInput.rentAbroad !== null
      ? num(livingInput.rentAbroad)
      : livingInput.rentBasis === "typical-home"
        ? place?.familyRentUsd
          ? (num(place.familyRentUsd).div(usdRate) as D)
          : null
        : rentRatio === null
          ? null
          : (sydneyEquivalentRent.times(rentRatio) as D);
  const spendingRatio = place?.dailyCostRatio ? num(place.dailyCostRatio) : null;
  const feeSample = destination.education.schoolFee;
  const publishedFee = feeSample
    ? (num(feeSample.low).plus(num(feeSample.high)).div(2).div(exchangeRate(feeSample.currency, crossCountry)) as D)
    : null;
  const wantsPublishedFee = livingInput.schoolFeeAbroad === null && livingInput.schoolBasis === "published";
  const schoolFeeUsed =
    livingInput.schoolFeeAbroad !== null
      ? num(livingInput.schoolFeeAbroad)
      : ((wantsPublishedFee ? publishedFee : null) ?? num(livingInput.schoolFeeAustralia));
  if (livingInput.include) {
    if (rentUsed === null || spendingRatio === null) flags.add("living-costs-missing");
    if (wantsPublishedFee && publishedFee === null && household.childrenInSchool > 0) flags.add("school-fee-missing");
  }
  const noLiving: LivingYear = { housing: ZERO, spending: ZERO, school: ZERO, university: ZERO };
  const livingFor = (yearNumber: number): { stay: LivingYear; leave: LivingYear } => {
    if (!livingInput.include) return { stay: noLiving, leave: noLiving };
    const starting = Math.min(household.childrenStartingUniversity, household.childrenInSchool);
    const atUniversity =
      yearNumber >= household.firstUniversityYear && yearNumber < household.firstUniversityYear + household.degreeYears ? starting : 0;
    const atSchool = household.childrenInSchool - (yearNumber >= household.firstUniversityYear ? starting : 0);
    return {
      stay: {
        housing: ownsHome ? ZERO : num(livingInput.rentInAustralia),
        spending: num(livingInput.spending),
        school: num(livingInput.schoolFeeAustralia).times(atSchool) as D,
        university: num(livingInput.universityAustralia).times(atUniversity) as D,
      },
      leave: {
        housing: rentUsed ?? sydneyEquivalentRent,
        spending: num(livingInput.spending).times(spendingRatio ?? ONE) as D,
        school: schoolFeeUsed.times(atSchool) as D,
        university: num(livingInput.universityAbroad).times(atUniversity) as D,
      },
    };
  };
  const livingTotal = (living: LivingYear): D => living.housing.plus(living.spending).plus(living.school).plus(living.university) as D;

  // ---- Year by year -----------------------------------------------------------------
  const rate = exchangeRate(destination.currency, crossCountry);
  const lockedYearly = capital.times(num(assumptions.lockedCapitalRate)) as D;
  const foreignOwner = household.australianStatus !== "citizen";
  const landTaxOn = (landReal: D, price: D, foreign: boolean): D =>
    assumptions.nswLandTax
      ? (nswLandTax(landReal.times(num(assumptions.landShare)).times(price) as D, au.departure, foreign).div(price) as D)
      : ZERO;
  const cashInAustralia = num(plan.cashInAustralia);
  const realisedShare = num(assumptions.realisedShareOfGrowth);

  const abroadPeople = (flows: HouseholdFlows, pools: Pool[], landTax: D, gains: D, auGains: D, auTaxes: D[]): AbroadIncome[] => {
    const offshore = pools.filter((pool) => !pool.australian);
    const offshoreValue = sum(offshore.map((pool) => pool.value));
    const offshoreCost = sum(
      offshore.map((pool) => positive(pool.laterNominalBase.minus(pool.earlierNominal).div(startPrice) as D)),
    );
    const australianDividends = flows.franked.plus(flows.unfranked).plus(flows.trust) as D;
    const australianInterest = positive(flows.interest).times(cashInAustralia) as D;
    return people.map((person) => {
      const share = shareOf(person);
      return {
        wages: incomesAbroad[person]!,
        dividends: australianDividends.plus(flows.foreign).times(share) as D,
        interest: positive(flows.interest).times(share) as D,
        rent: positive(flows.rent.minus(landTax) as D).times(share) as D,
        gains: gains.times(share) as D,
        offshoreShares: { value: offshoreValue.times(share) as D, cost: offshoreCost.times(share) as D },
        offshoreDividends: flows.foreign.times(share) as D,
        australianTax: auTaxes[person]!,
        australianDividends: australianDividends.times(share) as D,
        australianInterest: australianInterest.times(share) as D,
        australianGains: auGains.times(share) as D,
      };
    });
  };
  const abroadTax = (incomesNow: AbroadIncome[], activeRegime: NewcomerRegime | null, financialWealth: D): DestinationTaxResult =>
    destinationTax(destination, incomesNow, {
      regime: activeRegime,
      remittedShare: num(assumptions.remittedShare),
      exchangeRate: rate,
      financialWealth,
    });

  const years: YearRow[] = [];
  const totals = {
    work: ZERO,
    investment: ZERO,
    tax: ZERO,
    living: ZERO,
    locked: ZERO,
    growth: ZERO,
  };
  let firstYearDestinationTax: DestinationTaxResult | null = null;
  let firstLiving = livingFor(1);
  let lastStayIncome: PersonIncome[] = [];
  let lastStayTax: D[] = [];
  let lastLeaveIncome: PersonIncome[] = [];
  let lastLeaveTax: D[] = [];
  let lastAbroad: AbroadIncome[] = [];
  let lastRegime: NewcomerRegime | null = null;

  // ---- Closing both households out ----------------------------------------------------
  const deferredTreaty = au.departure.deferredShareTreaties.find((entry) => entry.countries.includes(countryOf(destination.code)));
  /**
   * Sells everything on both sides after `yearsAway` years. Run for every year
   * so the break-even year compares like with like.
   */
  const closeOut = (yearsAway: number): Closing => {
    const endMonth = time.departure + yearsAway * 12;
    const endPrice = time.priceAt(endMonth);
    const options = optionsFor(endMonth);
    const closing: Closing = {
      stayTax: ZERO,
      leaveAustralianTax: ZERO,
      leaveDestinationTax: ZERO,
      staySellingCosts: ZERO,
      leaveSellingCosts: ZERO,
      withheldAtSettlement: ZERO,
    };
    closing.staySellingCosts = stay.home.plus(stay.investment).times(sellingRate) as D;
    const stayInvestmentState: PropertyState = { value: stay.investment, source: investment };
    const stayClosing: SplitGain[] = stay.pools.map((pool, index) =>
      trading && index < 2
        ? { earlier: embeddedGain(pool, endPrice), later: ZERO, discount: ZERO }
        : residentGain(pool, endPrice, discountAt([auShares, intlShares, company][index]!.boughtMonth, endMonth)),
    );
    if (stay.investment.greaterThan(0)) {
      stayClosing.push(residentPropertyGain(stayInvestmentState, sellingRate, endPrice, time, discountAt(investment.boughtMonth, endMonth)));
    }
    closing.stayTax = sum(
      people.map((person) => {
        const income = lastStayIncome[person]!;
        const added = addGains(income, stayClosing, shareOf(person));
        return residentTotal(added, endMonth, options).minus(lastStayTax[person]!) as D;
      }),
    );

    // Leaving: what is still taxed by Australia, and as what kind of resident.
    const asResident: SplitGain[] = [];
    const asForeign: SplitGain[] = [];
    if (leave.home.greaterThan(0)) {
      const costs = leave.home.times(sellingRate) as D;
      closing.leaveSellingCosts = closing.leaveSellingCosts.plus(costs) as D;
      if (plan.home === "rent-return") {
        const exemptYears = au.departure.mainResidenceAbsenceYears;
        if (yearsAway > exemptYears) {
          if (yearsAway === input.yearsAway) flags.add("home-over-six-years");
          // Value when first let becomes the cost base (s 118-192), and only
          // the years past the sixth are taxable. No resident days since then.
          const gain = positive(leave.home.minus(costs).minus(home.value.div(endPrice)) as D);
          asResident.push({
            earlier: ZERO,
            later: gain.times(yearsAway - exemptYears).div(yearsAway) as D,
            discount: ZERO,
          });
        }
      } else {
        flags.add("home-sold-abroad");
        asForeign.push(mixedResidencyGain(home, leave.home.minus(costs) as D, endMonth, time, au));
        closing.withheldAtSettlement = closing.withheldAtSettlement.plus(
          leave.home.times(num(au.departure.foreignResidentCapitalGainsWithholding)),
        ) as D;
      }
    }
    if (leave.investment.greaterThan(0)) {
      const costs = leave.investment.times(sellingRate) as D;
      closing.leaveSellingCosts = closing.leaveSellingCosts.plus(costs) as D;
      const soldAsResident = plan.investmentProperty === "keep" && plan.returnsToAustralia;
      const gain = mixedResidencyGain(investment, leave.investment.minus(costs) as D, endMonth, time, au);
      (soldAsResident ? asResident : asForeign).push(gain);
      if (!soldAsResident) {
        closing.withheldAtSettlement = closing.withheldAtSettlement.plus(
          leave.investment.times(num(au.departure.foreignResidentCapitalGainsWithholding)),
        ) as D;
      }
    }

    let sharesSoldAbroad = ZERO;
    let sharesTaxedByBoth = ZERO;
    const shareSources = [auShares, intlShares, company];
    const shareForeign: SplitGain[] = [];
    if (plan.shares === "defer-return") {
      leave.pools.slice(0, 3).forEach((pool, index) => {
        if (pool.value.greaterThan(0)) asResident.push(mixedResidencyGain(shareSources[index]!, pool.value, endMonth, time, au));
      });
    } else if (plan.shares === "defer-sell") {
      sharesSoldAbroad = sum(leave.pools.slice(0, 3).map((pool) => embeddedGain(pool, endPrice)));
      const australiaTaxes = deferredTreaty === undefined || yearsAway <= deferredTreaty.years;
      if (deferredTreaty) flags.add("deferred-years-treaty");
      if (australiaTaxes) {
        sharesTaxedByBoth = sharesSoldAbroad;
        leave.pools.slice(0, 3).forEach((pool, index) => {
          if (pool.value.greaterThan(0)) shareForeign.push(mixedResidencyGain(shareSources[index]!, pool.value, endMonth, time, au));
        });
      }
    }
    // Anything not deferred is reset to market value on becoming a resident
    // again (s 855-45), so only people who stay away owe tax on it abroad.
    const undeferred = plan.shares === "pay" ? leave.pools : leave.pools.slice(3);
    if (!plan.returnsToAustralia) {
      sharesSoldAbroad = sharesSoldAbroad.plus(sum(undeferred.map((pool) => embeddedGain(pool, endPrice)))) as D;
    }

    const residentPart = sum(
      people.map((person) => {
        if (asResident.length === 0) return ZERO;
        const base: PersonIncome = { ...lastStayIncome[person]!, gains: [], tradingGains: ZERO };
        return residentTotal(addGains(base, asResident, shareOf(person)), endMonth, options).minus(
          residentTotal(base, endMonth, options),
        ) as D;
      }),
    );
    const foreignOnly = (gains: SplitGain[], person: number): D =>
      nonResidentTotal(addGains(lastLeaveIncome[person]!, gains, shareOf(person)), endMonth).minus(lastLeaveTax[person]!) as D;
    const foreignProperty = people.map((person) => (asForeign.length === 0 ? ZERO : foreignOnly(asForeign, person)));
    const foreignAll = people.map((person) =>
      asForeign.length + shareForeign.length === 0 ? ZERO : foreignOnly([...asForeign, ...shareForeign], person),
    );
    closing.leaveAustralianTax = residentPart.plus(sum(foreignAll)) as D;

    if (sharesSoldAbroad.greaterThan(0)) {
      const incomesWithSale = lastAbroad.map((person, index) => ({
        ...person,
        gains: person.gains.plus(sharesSoldAbroad.times(shareOf(index))) as D,
        australianGains: sharesTaxedByBoth.times(shareOf(index)) as D,
        australianTax: person.australianTax.plus(foreignAll[index]!).minus(foreignProperty[index]!) as D,
      }));
      const financialWealth = sum(leave.pools.map((pool) => pool.value)).plus(positive(leave.cash)) as D;
      const baseline = abroadTax(lastAbroad, lastRegime, financialWealth).total;
      closing.leaveDestinationTax = abroadTax(incomesWithSale, lastRegime, financialWealth).total.minus(baseline) as D;
    }
    return closing;
  };

  const noClosing: Closing = {
    stayTax: ZERO,
    leaveAustralianTax: ZERO,
    leaveDestinationTax: ZERO,
    staySellingCosts: ZERO,
    leaveSellingCosts: ZERO,
    withheldAtSettlement: ZERO,
  };
  let finalClosing = noClosing;

  for (let yearNumber = 1; yearNumber <= input.yearsAway; yearNumber += 1) {
    const month = time.departure + yearNumber * 12;
    const price = time.priceAt(month);
    const activeRegime = regime && (regime.years === null || yearNumber <= regime.years) ? regime : null;
    const options = optionsFor(month);
    const living = livingFor(yearNumber);
    if (yearNumber === 1) firstLiving = living;

    // Staying in Sydney.
    const stayFlows = flowsFor(stay.pools, stay.cash, stay.investment);
    const stayGains: SplitGain[] = [];
    let stayTrading = ZERO;
    let stayGrowth = ZERO;
    stay.pools = stay.pools.map((pool, index) => {
      const bought = [auShares, intlShares, company][index]!.boughtMonth;
      const step = advancePool(pool, time, month, realisedShare);
      stayGrowth = stayGrowth.plus(step.growth) as D;
      if (step.sold.isZero()) return step.pool;
      if (trading) stayTrading = stayTrading.plus(embeddedGain(step.pool, price).times(step.sold)) as D;
      else stayGains.push(scaleGain(residentGain(step.pool, price, discountAt(bought, month)), step.sold));
      return rebuy(step.pool, price, step.sold);
    });
    const stayLandTax = landTaxOn(stay.investment, price, false);
    lastStayIncome = people.map((person) => personIncome(person, incomes[person]!, stayFlows, stayLandTax, stayGains, stayTrading));
    lastStayTax = lastStayIncome.map((income) => residentTotal(income, month, options));
    const stayTax = sum(lastStayTax).plus(stayLandTax) as D;
    const stayPropertyGrowth = stay.home.plus(stay.investment).times(ONE.plus(propertyGrowth).div(inflation).minus(ONE)) as D;
    const stayErosion = stay.cash.div(inflation).minus(stay.cash) as D;
    stay.home = stay.home.times(ONE.plus(propertyGrowth)).div(inflation) as D;
    stay.investment = stay.investment.times(ONE.plus(propertyGrowth)).div(inflation) as D;
    stay.cash = stay.cash
      .plus(stayErosion)
      .plus(sum(incomes))
      .plus(totalFlows(stayFlows))
      .minus(stayTax)
      .minus(livingTotal(living.stay)) as D;

    // Living abroad.
    const rented = leave.home.plus(leave.investment) as D;
    const leaveFlows = flowsFor(leave.pools, leave.cash, rented);
    let abroadGains = ZERO;
    let leaveGrowth = ZERO;
    leave.pools = leave.pools.map((pool) => {
      const step = advancePool(pool, time, month, realisedShare);
      leaveGrowth = leaveGrowth.plus(step.growth) as D;
      if (step.sold.isZero()) return step.pool;
      abroadGains = abroadGains.plus(embeddedGain(step.pool, price).times(step.sold)) as D;
      return rebuy(step.pool, price, step.sold);
    });
    const leaveLandTax = landTaxOn(rented, price, foreignOwner && rented.greaterThan(0));
    if (leaveLandTax.greaterThan(0) && foreignOwner) flags.add("land-tax-surcharge");
    const australianInterestFlows: HouseholdFlows = {
      ...leaveFlows,
      interest: positive(leaveFlows.interest).times(cashInAustralia) as D,
    };
    lastLeaveIncome = people.map((person) => personIncome(person, ZERO, australianInterestFlows, leaveLandTax, [], ZERO));
    lastLeaveTax = lastLeaveIncome.map((income) => nonResidentTotal(income, month));
    lastAbroad = abroadPeople(leaveFlows, leave.pools, leaveLandTax, abroadGains, ZERO, lastLeaveTax);
    const financialWealth = sum(leave.pools.map((pool) => pool.value)).plus(positive(leave.cash)) as D;
    const abroad = abroadTax(lastAbroad, activeRegime, financialWealth);
    lastRegime = activeRegime;
    if (firstYearDestinationTax === null) firstYearDestinationTax = abroad;
    const australianTax = sum(lastLeaveTax);
    const leaveTax = abroad.total.plus(australianTax).plus(leaveLandTax) as D;
    const leavePropertyGrowth = rented.times(ONE.plus(propertyGrowth).div(inflation).minus(ONE)) as D;
    const leaveErosion = leave.cash.div(inflation).minus(leave.cash) as D;
    leave.home = leave.home.times(ONE.plus(propertyGrowth)).div(inflation) as D;
    leave.investment = leave.investment.times(ONE.plus(propertyGrowth)).div(inflation) as D;
    leave.cash = leave.cash
      .plus(leaveErosion)
      .plus(sum(incomesAbroad))
      .plus(totalFlows(leaveFlows))
      .minus(leaveTax)
      .minus(livingTotal(living.leave))
      .minus(lockedYearly) as D;
    if (leave.cash.isNegative()) flags.add("borrowed-during-stay");

    const settles = assumptions.settleAtEnd && (settings.everyYear || yearNumber === input.yearsAway);
    const closed = settles ? closeOut(yearNumber) : noClosing;
    if (yearNumber === input.yearsAway) finalClosing = closed;

    const workIncome = sum(incomesAbroad).minus(sum(incomes)) as D;
    const investmentIncome = totalFlows(leaveFlows).minus(totalFlows(stayFlows)) as D;
    const taxSaved = stayTax.minus(leaveTax) as D;
    const livingCosts = livingTotal(living.stay).minus(livingTotal(living.leave)) as D;
    const assetGrowth = leaveGrowth
      .plus(leavePropertyGrowth)
      .plus(leaveErosion)
      .minus(stayGrowth)
      .minus(stayPropertyGrowth)
      .minus(stayErosion) as D;
    totals.work = totals.work.plus(workIncome) as D;
    totals.investment = totals.investment.plus(investmentIncome) as D;
    totals.tax = totals.tax.plus(taxSaved) as D;
    totals.living = totals.living.plus(livingCosts) as D;
    totals.locked = totals.locked.minus(lockedYearly) as D;
    totals.growth = totals.growth.plus(assetGrowth) as D;
    years.push({
      year: yearNumber,
      endsIn: formatMonth(month),
      regime: activeRegime?.name ?? null,
      stayTax,
      destinationTax: abroad.total,
      australianTax,
      landTax: leaveLandTax,
      workIncome,
      investmentIncome,
      livingCosts,
      lockedCapital: lockedYearly.negated() as D,
      taxSaved,
      benefit: workIncome.plus(investmentIncome).plus(taxSaved).plus(livingCosts).minus(lockedYearly) as D,
      assetGrowth,
      position: wealthOf(leave)
        .minus(closed.leaveAustralianTax)
        .minus(closed.leaveDestinationTax)
        .minus(closed.leaveSellingCosts)
        .minus(wealthOf(stay).minus(closed.stayTax).minus(closed.staySellingCosts)) as D,
    });
  }

  const closing = finalClosing;
  const endMonth = time.departure + input.yearsAway * 12;
  const options = optionsFor(endMonth);
  let homeTaxAtRisk: D | null = null;
  if (plan.home === "rent-return" && ownsHome && time.departure < time.reform && home.earlier.greaterThan(0)) {
    const { earlier, discount } = mixedResidencyGain(home, leave.home, endMonth, time, au);
    homeTaxAtRisk = sum(
      people.map((person) => {
        const base: PersonIncome = { ...lastStayIncome[person]!, gains: [], tradingGains: ZERO };
        return residentTotal(addGains(base, [{ earlier, later: ZERO, discount }], shareOf(person)), endMonth, options).minus(
          residentTotal(base, endMonth, options),
        ) as D;
      }),
    );
  }

  // ---- Reconcile --------------------------------------------------------------------------
  const stayWealth = wealthOf(stay).minus(closing.stayTax).minus(closing.staySellingCosts) as D;
  const leaveWealth = wealthOf(leave)
    .minus(closing.leaveAustralianTax)
    .minus(closing.leaveDestinationTax)
    .minus(closing.leaveSellingCosts) as D;
  const net = leaveWealth.minus(stayWealth) as D;
  const components: Components = {
    exitTax: exitTax.negated() as D,
    propertySellingCosts: propertySellingCosts.negated() as D,
    setupCosts: setupCosts.negated() as D,
    workIncome: totals.work,
    investmentIncome: totals.investment,
    yearlyTax: totals.tax,
    livingCosts: totals.living,
    lockedCapital: totals.locked,
    assetGrowth: totals.growth,
    closingTax: closing.stayTax.minus(closing.leaveAustralianTax).minus(closing.leaveDestinationTax) as D,
    closingSellingCosts: closing.staySellingCosts.minus(closing.leaveSellingCosts) as D,
  };
  const gap = sum(Object.values(components)).minus(net).abs();
  if (gap.greaterThan("0.01")) {
    throw new RelocationReconciliationError(`Components miss the net result by ${gap.toFixed(2)}`);
  }

  // Break-even: the first year after which leaving never falls behind again.
  let breakEvenYear: number | null = null;
  if (settings.everyYear && net.greaterThanOrEqualTo(0)) {
    breakEvenYear = input.yearsAway;
    for (let index = years.length - 2; index >= 0 && years[index]!.position.greaterThanOrEqualTo(0); index -= 1) {
      breakEvenYear = years[index]!.year;
    }
  }

  const cashBenefit = totals.work.plus(totals.investment).plus(totals.tax).plus(totals.living).plus(totals.locked);
  if (deferring) flags.add("deferral-all-or-nothing");
  if (homeTaxAtRisk !== null) flags.add("home-kept-over-reform");
  if (num(holdings.company.value).greaterThan(0)) flags.add("company-worth-checking");
  if (num(holdings.trust.netAssets).greaterThan(0)) flags.add("trust-reporting");
  if (countryOf(destination.code) === "US" && num(holdings.australianFunds).greaterThan(0) && !plan.replaceShares) flags.add("us-fund-rules");
  if (trading) flags.add("trading-abroad");
  if (destination.exitTax.applies) flags.add("exit-tax-abroad");
  if ((plan.home === "sell-abroad" || plan.investmentProperty === "sell-abroad") && destination.taxSystem.kind === "worldwide") {
    flags.add("australian-property-abroad-tax");
  }
  if (route.minimumAnnualIncome && sum(incomesAbroad).lessThan(toAud(route.minimumAnnualIncome, crossCountry))) {
    flags.add("income-below-route-minimum");
  }

  return {
    net,
    components,
    upfrontCost: exitTax.plus(propertySellingCosts).plus(setupCosts) as D,
    averageBenefit: cashBenefit.div(input.yearsAway) as D,
    firstYear: years[0]!,
    years,
    breakEvenYear,
    exitItems,
    exitTax,
    closing,
    firstYearDestinationTax: firstYearDestinationTax!,
    living: { stay: firstLiving.stay, leave: firstLiving.leave, rentUsed, schoolFeeUsed },
    setup: { routeFees, relocation, capital },
    stayWealth,
    leaveWealth,
    startingWealth,
    taxSavedFirstYear: years[0]!.taxSaved,
    flags: [...flags],
    homeTaxAtRisk,
    route,
    regime,
  };
}

/** Investment property sold by someone who never left. Today's dollars. */
function residentPropertyGain(property: PropertyState, sellingRate: D, price: D, time: Timeline, discount: D): SplitGain {
  const proceeds = property.value.times(ONE.minus(sellingRate)) as D;
  const baseMonth = Math.max(time.reform, property.source.boughtMonth);
  const factor = price.div(time.priceAt(baseMonth)) as D;
  return {
    earlier: property.source.earlier.div(price) as D,
    later: laterGain(proceeds, property.source.laterBase.div(price) as D, factor),
    discount,
  };
}

function addGains(income: PersonIncome, gains: SplitGain[], share: D): PersonIncome {
  return { ...income, gains: [...income.gains, ...gains.map((gain) => scaleGain(gain, share))] };
}

