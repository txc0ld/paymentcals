/** Whole-month arithmetic. Days are not needed at this model's precision. */

export interface YearMonth {
  year: number;
  month: number;
}

export function parseMonth(value: string): YearMonth {
  const [year, month] = value.split("-").map(Number);
  return { year: year!, month: month! };
}

/** Months from the start of year 0. */
export const monthIndex = ({ year, month }: YearMonth): number => year * 12 + (month - 1);

export const formatMonth = (index: number): string =>
  `${Math.floor(index / 12)}-${String((index % 12) + 1).padStart(2, "0")}`;

/** Months of the Australian income year (from 1 July) up to the end of `month`. */
export const monthsIntoIncomeYear = (month: number): number => (month >= 7 ? month - 6 : month + 6);

/** Quarter index, for CPI quarters. */
export const quarterIndex = (index: number): number => Math.floor(index / 3);
