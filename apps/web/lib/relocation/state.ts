import {
  STRATEGY_IDS,
  applyStrategy,
  profileInput,
  strategyOf,
  zRelocationInput,
  type MovePlan,
  type ProfileId,
  type RelocationInput,
  type StrategyId,
} from "@paymentcalcs/engine-relocation";
import { Dec } from "@paymentcalcs/calculation-core";
import { parseMoneyInput } from "../money-input";

/**
 * Form state for the leaving-Australia calculator: flat strings and switches,
 * exactly what the visitor typed. It becomes a typed engine input only at the
 * calculation boundary.
 */

type FieldKind = "money" | "optional-money" | "percent" | "whole" | "switch" | "text";

const FIELDS = {
  departure: ["departure", "text"],
  yearsAway: ["yearsAway", "whole"],
  destination: ["destinationCode", "text"],
  route: ["routeId", "text"],
  citizenship: ["household.citizenship", "text"],
  adults: ["household.adults", "whole"],
  australianStatus: ["household.australianStatus", "text"],
  temporaryResident: ["household.temporaryResident", "switch"],
  childrenInSchool: ["household.childrenInSchool", "whole"],
  childrenStartingUniversity: ["household.childrenStartingUniversity", "whole"],
  firstUniversityYear: ["household.firstUniversityYear", "whole"],
  degreeYears: ["household.degreeYears", "whole"],
  income1: ["income.person1", "money"],
  income2: ["income.person2", "money"],
  incomeAbroad1: ["income.person1Abroad", "money"],
  incomeAbroad2: ["income.person2Abroad", "money"],
  splitInvestments: ["income.investmentsSplitEqually", "switch"],
  auValue: ["holdings.australianShares.value", "money"],
  auCost: ["holdings.australianShares.costBase", "money"],
  auYear: ["holdings.australianShares.yearBought", "whole"],
  au2027: ["holdings.australianShares.value2027", "optional-money"],
  intlValue: ["holdings.internationalShares.value", "money"],
  intlCost: ["holdings.internationalShares.costBase", "money"],
  intlYear: ["holdings.internationalShares.yearBought", "whole"],
  intl2027: ["holdings.internationalShares.value2027", "optional-money"],
  australianFunds: ["holdings.australianFunds", "money"],
  cash: ["holdings.cash", "money"],
  homeValue: ["holdings.home.value", "money"],
  homeCost: ["holdings.home.costBase", "money"],
  homeYear: ["holdings.home.yearBought", "whole"],
  home2027: ["holdings.home.value2027", "optional-money"],
  propertyValue: ["holdings.investmentProperty.value", "money"],
  propertyCost: ["holdings.investmentProperty.costBase", "money"],
  propertyYear: ["holdings.investmentProperty.yearBought", "whole"],
  property2027: ["holdings.investmentProperty.value2027", "optional-money"],
  companyValue: ["holdings.company.value", "money"],
  companyCost: ["holdings.company.costBase", "money"],
  companyYear: ["holdings.company.yearBought", "whole"],
  company2027: ["holdings.company.value2027", "optional-money"],
  companyDividends: ["holdings.company.dividends", "money"],
  trustAssets: ["holdings.trust.netAssets", "money"],
  trustGains: ["holdings.trust.unrealisedGains", "money"],
  trustDistributions: ["holdings.trust.distributions", "money"],
  trustPlan: ["holdings.trust.plan", "text"],
  planShares: ["plan.shares", "text"],
  planReplaceShares: ["plan.replaceShares", "switch"],
  planHome: ["plan.home", "text"],
  planProperty: ["plan.investmentProperty", "text"],
  returnsToAustralia: ["plan.returnsToAustralia", "switch"],
  cashInAustralia: ["plan.cashInAustralia", "percent"],
  saleProceeds: ["plan.saleProceeds", "text"],
  relocation: ["costs.relocation", "money"],
  includeLiving: ["living.include", "switch"],
  spending: ["living.spending", "money"],
  rentInAustralia: ["living.rentInAustralia", "money"],
  homeRentalYield: ["living.homeRentalYield", "percent"],
  rentBasis: ["living.rentBasis", "text"],
  rentAbroad: ["living.rentAbroad", "optional-money"],
  schoolFeeAustralia: ["living.schoolFeeAustralia", "money"],
  schoolBasis: ["living.schoolBasis", "text"],
  schoolFeeAbroad: ["living.schoolFeeAbroad", "optional-money"],
  universityAustralia: ["living.universityAustralia", "money"],
  universityAbroad: ["living.universityAbroad", "money"],
  auGrowth: ["assumptions.australianShareGrowth", "percent"],
  auYield: ["assumptions.australianShareYield", "percent"],
  frankedShare: ["assumptions.frankedShare", "percent"],
  intlGrowth: ["assumptions.internationalShareGrowth", "percent"],
  intlYield: ["assumptions.internationalShareYield", "percent"],
  realisedShare: ["assumptions.realisedShareOfGrowth", "percent"],
  tradingAccount: ["assumptions.tradingAccount", "switch"],
  cashRate: ["assumptions.cashRate", "percent"],
  propertyGrowth: ["assumptions.propertyGrowth", "percent"],
  rentalYield: ["assumptions.rentalYield", "percent"],
  landShare: ["assumptions.landShare", "percent"],
  nswLandTax: ["assumptions.nswLandTax", "switch"],
  cpi: ["assumptions.cpi", "percent"],
  sellingCostRate: ["assumptions.sellingCostRate", "percent"],
  remittedShare: ["assumptions.remittedShare", "percent"],
  lockedCapitalRate: ["assumptions.lockedCapitalRate", "percent"],
  settleAtEnd: ["assumptions.settleAtEnd", "switch"],
} as const satisfies Record<string, readonly [string, FieldKind]>;

export type FieldKey = keyof typeof FIELDS;
type SwitchKey = { [K in FieldKey]: (typeof FIELDS)[K][1] extends "switch" ? K : never }[FieldKey];

export type FormState = { [K in FieldKey]: K extends SwitchKey ? boolean : string } & {
  profile: ProfileId;
  /** "" = ordinary rules. */
  regime: string;
  sameIncomeAbroad: boolean;
  /** Use the newcomer concession with the lowest tax in every comparison. */
  compareConcessions: boolean;
};

const FIELD_KEYS = Object.keys(FIELDS) as FieldKey[];

type Tree = { [key: string]: Tree | string | number | boolean | null };

function read(tree: Tree, path: string): string | number | boolean | null {
  return path.split(".").reduce<Tree | string | number | boolean | null>((node, key) => (node as Tree)[key]!, tree) as
    | string
    | number
    | boolean
    | null;
}

function write(tree: Tree, path: string, value: string | number | boolean | null): void {
  const keys = path.split(".");
  let node = tree;
  for (const key of keys.slice(0, -1)) node = (node[key] ??= {}) as Tree;
  node[keys.at(-1)!] = value;
}

const groupDigits = (value: string): string => value.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
const toPercentText = (value: string): string => new Dec(value).times(100).toString();

export const DEFAULT_DEPARTURE = "2027-12";
export const DEFAULT_DESTINATION = "sg";

/** Everything a profile sets. The destination, route and dates stay as they are. */
export function profileState(profile: ProfileId): FormState {
  const input = profileInput(profile, {
    asOf: "2026-12",
    departure: DEFAULT_DEPARTURE,
    destinationCode: DEFAULT_DESTINATION,
    routeId: "",
  }) as unknown as Tree;
  const state: Record<string, string | boolean> = { profile, regime: "", sameIncomeAbroad: true, compareConcessions: false };
  for (const key of FIELD_KEYS) {
    const [path, kind] = FIELDS[key];
    const value = read(input, path);
    if (kind === "switch") state[key] = value === true;
    else if (value === null) state[key] = "";
    else if (kind === "percent") state[key] = toPercentText(String(value));
    else if (kind === "money" || kind === "optional-money") state[key] = groupDigits(String(value));
    else state[key] = String(value);
  }
  return state as FormState;
}

export const PLAN_KEYS = [
  "planShares",
  "planReplaceShares",
  "planHome",
  "planProperty",
  "returnsToAustralia",
  "cashInAustralia",
  "saleProceeds",
] as const satisfies readonly FieldKey[];

function planOf(state: FormState): MovePlan {
  return {
    shares: state.planShares as MovePlan["shares"],
    replaceShares: state.planReplaceShares,
    home: state.planHome as MovePlan["home"],
    investmentProperty: state.planProperty as MovePlan["investmentProperty"],
    returnsToAustralia: state.returnsToAustralia,
    cashInAustralia: percentToRate(state.cashInAustralia) ?? "0",
    saleProceeds: state.saleProceeds as MovePlan["saleProceeds"],
  };
}

export const currentStrategy = (state: FormState): StrategyId | "custom" => strategyOf(planOf(state));

export function withStrategy(state: FormState, id: StrategyId): FormState {
  const plan = applyStrategy(planOf(state), id);
  return {
    ...state,
    planShares: plan.shares,
    planReplaceShares: plan.replaceShares,
    planHome: plan.home,
    planProperty: plan.investmentProperty,
    returnsToAustralia: plan.returnsToAustralia,
    cashInAustralia: toPercentText(plan.cashInAustralia),
  };
}

export { STRATEGY_IDS };

/** "2.5" → "0.025"; null when it is not a number. */
function percentToRate(raw: string): string | null {
  const trimmed = raw.trim().replace(/%$/, "").trim();
  if (!/^-?\d{1,3}(\.\d{0,4})?$/.test(trimmed)) return null;
  const value = new Dec(trimmed).div(100);
  return value.abs().greaterThan(1) ? null : value.isZero() ? "0" : value.toString();
}

export type FieldErrors = Partial<Record<FieldKey, string>>;

export type ParsedState = { ok: true; input: RelocationInput } | { ok: false; errors: FieldErrors };

/**
 * Turns the form into an engine input. `routeId` and `regimeId` are passed in
 * because the defaults depend on the destination's rules.
 */
export function parseState(state: FormState, asOf: string, routeId: string): ParsedState {
  const errors: FieldErrors = {};
  const tree: Tree = { asOf, regimeId: state.regime || null };
  const source: FormState = state.sameIncomeAbroad
    ? { ...state, incomeAbroad1: state.income1, incomeAbroad2: state.income2 }
    : state;
  for (const key of FIELD_KEYS) {
    const [path, kind] = FIELDS[key];
    const raw = source[key];
    if (kind === "switch") {
      write(tree, path, raw === true);
      continue;
    }
    const text = String(raw);
    if (kind === "text") write(tree, path, text);
    else if (kind === "whole") {
      if (/^\d{1,4}$/.test(text.trim())) write(tree, path, Number(text));
      else errors[key] = "Enter a whole number.";
    } else if (kind === "percent") {
      const rate = percentToRate(text);
      if (rate === null) errors[key] = "Enter a percentage between -100 and 100.";
      else write(tree, path, rate);
    } else {
      const parsed = parseMoneyInput(text);
      if (parsed.ok && !parsed.money.minorUnits.startsWith("-")) {
        write(tree, path, new Dec(parsed.money.minorUnits).div(100).toFixed(2));
      } else if (kind === "optional-money" && !parsed.ok && parsed.error === null) write(tree, path, null);
      else errors[key] = !parsed.ok && parsed.error ? parsed.error : "Enter an amount, or 0.";
    }
  }
  write(tree, "routeId", routeId);
  if (Object.keys(errors).length > 0) return { ok: false, errors };
  const result = zRelocationInput.safeParse(tree);
  if (result.success) return { ok: true, input: result.data };
  for (const issue of result.error.issues) {
    const path = issue.path.join(".");
    const key = FIELD_KEYS.find((entry) => FIELDS[entry][0] === path);
    errors[key ?? "departure"] = key && issue.code !== "custom" ? "This value is outside the range the calculator covers." : issue.message;
  }
  return { ok: false, errors };
}

/** Only what differs from the profile, so shared links stay short. */
export function changesFromProfile(state: FormState): Record<string, string | boolean> {
  const base = profileState(state.profile);
  const changes: Record<string, string | boolean> = { profile: state.profile };
  for (const key of Object.keys(base) as Array<keyof FormState>) {
    if (state[key] !== base[key]) changes[key] = state[key];
  }
  return changes;
}

const PROFILES: readonly string[] = ["professional", "investor", "family-office"];

/** Rebuilds state from a link, taking only known keys of the right type. */
export function stateFromChanges(changes: Record<string, unknown>): FormState {
  const profile = PROFILES.includes(String(changes.profile)) ? (changes.profile as ProfileId) : "investor";
  const state = profileState(profile) as Record<string, string | boolean>;
  for (const [key, value] of Object.entries(changes)) {
    if (key === "profile" || !(key in state)) continue;
    if (typeof value === "boolean" && typeof state[key] === "boolean") state[key] = value;
    if (typeof value === "string" && typeof state[key] === "string" && value.length <= 40) state[key] = value;
  }
  return state as FormState;
}
