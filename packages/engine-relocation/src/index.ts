export const RELOCATION_ENGINE_ID = "E25";
export const RELOCATION_ENGINE_VERSION = "0.1.0";

export * from "./cgt";
export * from "./au-tax";
export * from "./destination-tax";
export * from "./input";
export * from "./months";
export * from "./profiles";
export * from "./scores";
export {
  RIGHT_TO_LIVE_ROUTE,
  RelocationReconciliationError,
  RelocationRuleError,
  countryOf,
  exchangeRate,
  runRelocation,
  type Closing,
  type Components,
  type ExitItem,
  type LivingYear,
  type ModelFlag,
  type ModelRules,
  type RelocationResult,
  type RunSettings,
  type YearRow,
} from "./model";
export { bracketTax, num, type D } from "./math";
