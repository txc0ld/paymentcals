import type { Citizenship, DestinationRules, NewcomerRegime, ResidencyRoute } from "@paymentcalcs/rules-relocation";
import type { SourceRecordV1 } from "@paymentcalcs/calculation-core";
import type {
  Criterion,
  ExitItem,
  IncomeMix,
  ModelFlag,
  ProfileId,
  StrategyId,
} from "@paymentcalcs/engine-relocation";
import type { FormState } from "./state";

/** Dollar amounts cross the worker boundary as whole-dollar strings. */
export type Aud = string;

export interface SYear {
  year: number;
  endsIn: string;
  regime: string | null;
  stayTax: Aud;
  destinationTax: Aud;
  australianTax: Aud;
  landTax: Aud;
  leaveTax: Aud;
  workIncome: Aud;
  investmentIncome: Aud;
  livingCosts: Aud;
  lockedCapital: Aud;
  taxSaved: Aud;
  benefit: Aud;
  assetGrowth: Aud;
  position: Aud;
}

export type ComponentId =
  | "exitTax"
  | "propertySellingCosts"
  | "setupCosts"
  | "yearlyTax"
  | "workIncome"
  | "investmentIncome"
  | "livingCosts"
  | "lockedCapital"
  | "assetGrowth"
  | "closingTax"
  | "closingSellingCosts";

export interface SResult {
  net: Aud;
  components: Record<ComponentId, Aud>;
  upfrontCost: Aud;
  upfrontShare: string;
  averageBenefit: Aud;
  breakEvenYear: number | null;
  years: SYear[];
  exitTax: Aud;
  exitItems: Array<{ id: ExitItem["id"]; treatment: ExitItem["treatment"]; value: Aud; earlierGain: Aud; laterGain: Aud; tax: Aud; sellingCosts: Aud }>;
  closing: Record<"stayTax" | "leaveAustralianTax" | "leaveDestinationTax" | "staySellingCosts" | "leaveSellingCosts" | "withheldAtSettlement", Aud>;
  destinationTax: Record<"incomeTax" | "socialContributions" | "regimeCharge" | "wealthTax" | "foreignTaxCredit" | "total", Aud>;
  living: {
    stay: Record<"housing" | "spending" | "school" | "university", Aud>;
    leave: Record<"housing" | "spending" | "school" | "university", Aud>;
    rentUsed: Aud | null;
    schoolFeeUsed: Aud;
  };
  setup: Record<"routeFees" | "relocation" | "capital", Aud>;
  startingWealth: Aud;
  homeTaxAtRisk: Aud | null;
  flags: ModelFlag[];
}

export interface StrategyRow {
  id: StrategyId;
  net: Aud;
  exitTax: Aud;
  upfrontCost: Aud;
  averageBenefit: Aud;
  closing: Aud;
  breakEvenYear: number | null;
  positions: Aud[];
}

export interface PlaceFacts {
  dailyCostRatio: string | null;
  dailyCostBasis: string;
  dailyCostPlace: string;
  rentRatio: string | null;
  familyRent: Aud | null;
  familyRentBasis: string;
  pisa: { year: number; mathematics: number; reading: number; science: number } | null;
}

export interface MainPayload {
  asOf: string;
  draft: boolean;
  destination: DestinationRules;
  destinationSources: SourceRecordV1[];
  australianSources: SourceRecordV1[];
  crossCountrySources: SourceRecordV1[];
  rulePackIds: string[];
  retrievedAt: string;
  destinations: Array<{ code: string; name: string; region: DestinationRules["region"] }>;
  citizenships: Array<{ code: string; name: string }>;
  citizenship: Citizenship | null;
  routes: ResidencyRoute[];
  routeId: string;
  regimes: NewcomerRegime[];
  regime: NewcomerRegime | null;
  facts: PlaceFacts;
  sydney: PlaceFacts;
  exchangeRate: string;
  exchangeDate: string;
  result: SResult;
  strategies: StrategyRow[];
}

export interface CompareRow {
  code: string;
  name: string;
  region: DestinationRules["region"];
  routeName: string;
  regime: string | null;
  net: Aud;
  upfrontCost: Aud;
  capital: Aud;
  firstYearTax: Aud;
  taxSaved: Aud;
  averageBenefit: Aud;
  breakEvenYear: number | null;
  treaty: DestinationRules["treatyWithAustralia"]["status"];
  ease: number;
  passport: number | null;
  passportYears: string;
  yearsToPermanentResidence: number | null;
  dual: string;
  facts: PlaceFacts;
  schoolScore: number | null;
  /** false = no published rent or living cost, so the net leaves a gap. */
  livingKnown: boolean;
  confidence: "primary" | "secondary" | "unverified";
  noLocalWork: boolean;
}

export type SensitivityId =
  | "base"
  | "no-living"
  | "half-pay"
  | "no-pay"
  | "retired"
  | "share-low"
  | "share-high"
  | "dear-aud"
  | "unsettled";

export interface ScenarioPayload {
  sensitivities: Array<{ id: SensitivityId; net: Aud }>;
  property: Array<{ growth: string; net: Aud; ahead: number }>;
  grid: Array<{ code: string; name: string; property: Aud[]; strategies: Record<StrategyId, Aud> }>;
}

export interface LeadersPayload {
  rows: Array<{ profile: ProfileId; strategy: StrategyId; top: Array<{ code: string; name: string; net: Aud }>; ahead: number }>;
  total: number;
}

export interface MixRow {
  code: string;
  name: string;
  region: DestinationRules["region"];
  homeRate: number;
  awayRate: number;
  saved: Aud;
  regime: string | null;
  ease: number;
  passport: number | null;
  passportYears: string;
  yearsToPermanentResidence: number | null;
  dual: string;
  routeName: string;
  capital: Aud;
}

export interface JobResults {
  main: MainPayload;
  compare: CompareRow[];
  scenarios: ScenarioPayload;
  leaders: LeadersPayload;
  mix: MixRow[];
}
export type JobKind = keyof JobResults;

export interface JobRequest {
  protocol: "pc-relocation-v1";
  id: number;
  kind: JobKind;
  state: FormState;
  mix?: IncomeMix;
  asOf: string;
  allowDraftRules: boolean;
}

export type JobResponse =
  | { protocol: "pc-relocation-v1"; id: number; kind: JobKind; ok: true; result: JobResults[JobKind] }
  | { protocol: "pc-relocation-v1"; id: number; kind: JobKind; ok: false; reason: "rules" | "input" | "failed"; error: string };

export type { Criterion };
