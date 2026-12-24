import { Dec, dec, type DecimalValue } from "@paymentcalcs/calculation-core";

export type D = DecimalValue;

export const ZERO: D = new Dec(0) as D;
export const ONE: D = new Dec(1) as D;

const parsed = new Map<string, D>();

/** Parsed decimal constant. Rule values repeat thousands of times per run. */
export function num(value: string | number): D {
  const key = String(value);
  let hit = parsed.get(key);
  if (!hit) {
    hit = dec(value) as D;
    if (parsed.size > 20000) parsed.clear();
    parsed.set(key, hit);
  }
  return hit;
}

export const max = (...values: D[]): D => Dec.max(...values) as D;
export const min = (...values: D[]): D => Dec.min(...values) as D;
export const positive = (value: D): D => (value.isNegative() ? ZERO : value);
export const sum = (values: readonly D[]): D =>
  values.reduce<D>((total, value) => total.plus(value) as D, ZERO);

export interface RateBand {
  over: string;
  upTo: string | null;
  rate: string;
}

interface Band {
  over: D;
  rate: D;
  /** Tax on everything below `over`. */
  base: D;
}

const compiled = new WeakMap<readonly RateBand[], Band[]>();

function compile(brackets: readonly RateBand[]): Band[] {
  let bands = compiled.get(brackets);
  if (!bands) {
    let base = ZERO;
    bands = brackets.map((bracket, index) => {
      const previous = brackets[index - 1];
      if (previous) {
        base = base.plus(num(bracket.over).minus(num(previous.over)).times(num(previous.rate))) as D;
      }
      return { over: num(bracket.over), rate: num(bracket.rate), base };
    });
    compiled.set(brackets, bands);
  }
  return bands;
}

/** Progressive tax on `income`. Brackets are contiguous and start at zero. */
export function bracketTax(income: D, brackets: readonly RateBand[]): D {
  const bands = compile(brackets);
  for (let index = bands.length - 1; index >= 0; index -= 1) {
    const band = bands[index]!;
    if (income.greaterThan(band.over)) {
      return band.base.plus(income.minus(band.over).times(band.rate)) as D;
    }
  }
  return ZERO;
}
