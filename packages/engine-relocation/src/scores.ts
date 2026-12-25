import type {
  Citizenship,
  CrossCountryRules,
  DestinationRules,
  NewcomerRegime,
  ResidencyRoute,
} from "@paymentcalcs/rules-relocation";
import { FULL_YEAR, NO_INCOME, residentTax, type AuRules } from "./au-tax";
import { destinationTax, NO_ABROAD_INCOME, regimeChangesTax } from "./destination-tax";
import { RIGHT_TO_LIVE_ROUTE, exchangeRate } from "./model";
import { ZERO, num, type D } from "./math";

/**
 * Residency and passport scores, and the ranking. Every weight here is a
 * PaymentCalcs judgement, shown on the page and open to change. None comes
 * from an official source.
 */

export const EASE_POINTS = {
  basis: { free_movement: 0, investment: 5, income: 10, points: 20, job: 20, discretion: 30 },
  /** Points per tenfold of locked capital above the starting amount. */
  capitalPerTenfold: 20,
  capitalFrom: 100_000,
  capitalCap: 40,
  perYearToPermanentResidence: 2,
  permanentResidenceCap: 20,
  noPermanentResidence: 20,
} as const;

export const PASSPORT_POINTS = {
  perYear: 5,
  yearsCap: 60,
  languageOrCivicsTest: 5,
  renounce: 25,
  restricted: 12,
  unknownRule: 10,
  ownCountryWithdraws: 20,
  militaryService: 5,
} as const;

export function hasRightToLive(citizenship: Citizenship | undefined, destinationCode: string): boolean {
  return citizenship?.rightToLive.includes(destinationCode.slice(0, 2)) ?? false;
}

const clampScore = (value: number): number => Math.round(Math.max(0, Math.min(100, value)));

export interface EaseResult {
  score: number;
  parts: Array<{ id: "basis" | "capital" | "permanent-residence" | "right-to-live"; points: number }>;
}

export function residencyEase(
  destination: DestinationRules,
  route: ResidencyRoute,
  citizenship: Citizenship | undefined,
  crossCountry: CrossCountryRules,
): EaseResult {
  if (hasRightToLive(citizenship, destination.code)) return { score: 100, parts: [{ id: "right-to-live", points: 0 }] };
  const basis = EASE_POINTS.basis[route.basis];
  let capital = 0;
  if (route.minimumCapital) {
    const aud = num(route.minimumCapital.amount).div(exchangeRate(route.minimumCapital.currency, crossCountry)).toNumber();
    capital = Math.min(
      EASE_POINTS.capitalCap,
      Math.max(0, Math.log10(aud / EASE_POINTS.capitalFrom) * EASE_POINTS.capitalPerTenfold),
    );
  }
  const years = destination.settlement.yearsToPermanentResidence;
  const permanent =
    route.leadsToPermanentResidence === "no" || years === null
      ? EASE_POINTS.noPermanentResidence
      : Math.min(EASE_POINTS.permanentResidenceCap, years * EASE_POINTS.perYearToPermanentResidence);
  return {
    score: clampScore(100 - basis - capital - permanent),
    parts: [
      { id: "basis", points: Math.round(basis) },
      { id: "capital", points: Math.round(capital) },
      { id: "permanent-residence", points: Math.round(permanent) },
    ],
  };
}

export interface PassportResult {
  /** null = no ordinary path to citizenship. */
  score: number | null;
  yearsMin: number | null;
  yearsMax: number | null;
}

export function passportEase(destination: DestinationRules, citizenship: Citizenship | undefined): PassportResult {
  const { settlement } = destination;
  const yearsMin = settlement.yearsToCitizenshipMin;
  const yearsMax = settlement.yearsToCitizenshipMax ?? yearsMin;
  if (yearsMin === null || yearsMax === null) return { score: null, yearsMin, yearsMax };
  let score = 100 - Math.min(PASSPORT_POINTS.yearsCap, ((yearsMin + yearsMax) / 2) * PASSPORT_POINTS.perYear);
  if (settlement.languageOrCivicsTest !== false) score -= PASSPORT_POINTS.languageOrCivicsTest;
  if (settlement.militaryService === true) score -= PASSPORT_POINTS.militaryService;
  if (settlement.dualCitizenship === "renounce") score -= PASSPORT_POINTS.renounce;
  else if (settlement.dualCitizenship === "restricted") score -= PASSPORT_POINTS.restricted;
  else if (settlement.dualCitizenship === "unknown") score -= PASSPORT_POINTS.unknownRule;
  if (settlement.dualCitizenship !== "renounce" && citizenship?.secondCitizenship === "lost") {
    score -= PASSPORT_POINTS.ownCountryWithdraws;
  }
  return { score: clampScore(score), yearsMin, yearsMax };
}

/** The route this model picks when the visitor has not chosen one. */
export function defaultRoute(
  destination: DestinationRules,
  citizenship: Citizenship | undefined,
  worksAbroad: boolean,
): ResidencyRoute {
  const open = destination.routes.filter((route) => route.openToNewApplicants);
  const routes = open.length > 0 ? open : destination.routes;
  if (hasRightToLive(citizenship, destination.code)) {
    return routes.find((route) => route.basis === "free_movement") ?? RIGHT_TO_LIVE_ROUTE;
  }
  const usable = routes.filter((route) => route.basis !== "free_movement");
  const pool = usable.length > 0 ? usable : routes;
  if (!worksAbroad) return pool.find((route) => route.localWork !== "yes") ?? pool[0]!;
  return pool.find((route) => route.localWork === "yes") ?? pool.find((route) => route.localWork === "conditional") ?? pool[0]!;
}

/** Routes to offer: a citizen's own right first, where there is one. */
export function routesFor(destination: DestinationRules, citizenship: Citizenship | undefined): ResidencyRoute[] {
  if (hasRightToLive(citizenship, destination.code)) {
    return destination.routes.some((route) => route.basis === "free_movement")
      ? destination.routes
      : [RIGHT_TO_LIVE_ROUTE, ...destination.routes];
  }
  const usable = destination.routes.filter((route) => route.basis !== "free_movement");
  return usable.length > 0 ? usable : destination.routes;
}

/** Newcomer regimes that are open and that the estimate can price. */
export const selectableRegimes = (destination: DestinationRules): NewcomerRegime[] =>
  destination.regimes.filter((regime) => regime.openToNewArrivals && regimeChangesTax(regime));

export interface IncomeMix {
  income: string;
  /** Shares of income; the rest is capital gains. */
  work: string;
  dividends: string;
  interest: string;
  years: number;
  useRegimes: boolean;
  remittedShare: string;
}

export interface MixResult {
  homeRate: number;
  awayRate: number;
  /** Average yearly tax saved over the period, today's dollars. */
  saved: D;
  regime: string | null;
}

/**
 * Actual tax on one person's income in both places. Dividends are foreign and
 * unfranked, and gains are taken as growth after 1 July 2027 on an indexed base.
 */
export function compareIncomeMix(
  mix: IncomeMix,
  destination: DestinationRules,
  au: AuRules,
  crossCountry: CrossCountryRules,
): MixResult {
  const income = num(mix.income);
  const wages = income.times(num(mix.work)) as D;
  const dividends = income.times(num(mix.dividends)) as D;
  const interest = income.times(num(mix.interest)) as D;
  const gains = income.minus(wages).minus(dividends).minus(interest) as D;
  const home = residentTax(
    { ...NO_INCOME, wages, foreignDividends: dividends, interest, gains: [{ earlier: ZERO, later: gains, discount: ZERO }] },
    au,
    FULL_YEAR,
  ).total;
  const options = {
    remittedShare: num(mix.remittedShare),
    exchangeRate: exchangeRate(destination.currency, crossCountry),
    financialWealth: ZERO,
  };
  const person = { ...NO_ABROAD_INCOME, wages, dividends, interest, gains };
  const ordinary = destinationTax(destination, [person], { ...options, regime: null }).total;
  let total = ordinary.times(mix.years) as D;
  let used: string | null = null;
  if (mix.useRegimes) {
    for (const regime of selectableRegimes(destination)) {
      const special = destinationTax(destination, [person], { ...options, regime }).total;
      const years = Math.min(mix.years, regime.years ?? mix.years);
      const candidate = special.times(years).plus(ordinary.times(mix.years - years)) as D;
      if (candidate.lessThan(total)) {
        total = candidate;
        used = regime.name;
      }
    }
  }
  const away = total.div(mix.years) as D;
  const rateOf = (tax: D): number => (income.isZero() ? 0 : tax.div(income).toNumber());
  return { homeRate: rateOf(home), awayRate: rateOf(away), saved: home.minus(away) as D, regime: used };
}

export const CRITERIA = ["money", "tax", "schools", "ease", "treaty", "living"] as const;
export type Criterion = (typeof CRITERIA)[number];
export type Weights = Record<Criterion, number>;

export const WEIGHT_PRESETS = {
  balanced: { money: 3, tax: 1, schools: 2, ease: 2, treaty: 1, living: 1 },
  money: { money: 5, tax: 2, schools: 0, ease: 1, treaty: 1, living: 1 },
  family: { money: 2, tax: 1, schools: 5, ease: 2, treaty: 1, living: 2 },
  simple: { money: 1, tax: 1, schools: 1, ease: 5, treaty: 3, living: 1 },
} as const satisfies Record<string, Weights>;

export type RawScores = Record<Criterion, number | null>;

export interface RankedPlace {
  code: string;
  score: number;
  criteria: Record<Criterion, number | null>;
}

/**
 * Scales each criterion from 0 (lowest in the list) to 100 (highest) and takes
 * the weighted average. A place with no data on a criterion is averaged over
 * the others instead of being marked down.
 */
export function rankPlaces(places: ReadonlyArray<{ code: string; raw: RawScores }>, weights: Weights): RankedPlace[] {
  const scaled = new Map<string, Record<Criterion, number | null>>(
    places.map((place) => [place.code, { money: null, tax: null, schools: null, ease: null, treaty: null, living: null }]),
  );
  for (const criterion of CRITERIA) {
    const values = places.flatMap((place) => (place.raw[criterion] === null ? [] : [place.raw[criterion]!]));
    if (values.length === 0) continue;
    const low = Math.min(...values);
    const high = Math.max(...values);
    for (const place of places) {
      const value = place.raw[criterion];
      if (value === null) continue;
      scaled.get(place.code)![criterion] = high === low ? 100 : ((value - low) / (high - low)) * 100;
    }
  }
  return places
    .map((place) => {
      const criteria = scaled.get(place.code)!;
      let weightSum = 0;
      let total = 0;
      for (const criterion of CRITERIA) {
        const value = criteria[criterion];
        if (value === null) continue;
        weightSum += weights[criterion];
        total += value * weights[criterion];
      }
      return { code: place.code, score: weightSum === 0 ? 0 : total / weightSum, criteria };
    })
    .sort((a, b) => b.score - a.score || a.code.localeCompare(b.code));
}

/** Treaty protection: 100 in force, 0 otherwise. */
export const treatyScore = (destination: DestinationRules): number =>
  destination.treatyWithAustralia.status === "in_force" ? 100 : 0;

/** Average of the three PISA 2025 subjects, where the place took part. */
export function schoolScore(code: string, crossCountry: CrossCountryRules): number | null {
  const pisa = crossCountry.places.find((place) => place.code === code)?.pisa;
  return pisa ? (pisa.mathematics + pisa.reading + pisa.science) / 3 : null;
}

