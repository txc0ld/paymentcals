import type { Aud } from "./protocol";

const MINUS = "−";

/** "-1234567" → "−$1,234,567". */
export function dollars(value: Aud): string {
  const negative = value.startsWith("-");
  const digits = negative ? value.slice(1) : value;
  return `${negative ? MINUS : ""}$${digits.replace(/\B(?=(\d{3})+(?!\d))/g, ",")}`;
}

/** Same, with a plus sign on gains. */
export const signedDollars = (value: Aud): string => (value.startsWith("-") || value === "0" ? dollars(value) : `+${dollars(value)}`);

/** "1234567" → "$1.23m"; for charts and tight columns. */
export function shortDollars(value: Aud, signed = false): string {
  const amount = Number(value);
  const size = Math.abs(amount);
  const text =
    size >= 999_500
      ? `$${(size / 1_000_000).toFixed(size >= 9_995_000 ? 1 : 2)}m`
      : size >= 1_000
        ? `$${Math.round(size / 1_000)}k`
        : `$${size}`;
  return `${amount < 0 ? MINUS : signed && amount > 0 ? "+" : ""}${text}`;
}

export const percent = (share: number, places = 0): string => `${(share * 100).toFixed(places)}%`;

/** "0.15" → "15%"; null → the fallback. */
export const ratePercent = (rate: string | null, fallback = "No limit"): string =>
  rate === null ? fallback : `${Number((Number(rate) * 100).toFixed(3))}%`;

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

export function monthLabel(value: string): string {
  const [year, month] = value.split("-");
  return `${MONTHS[Number(month) - 1] ?? ""} ${year}`;
}

export const localMoney = (money: { amount: string; currency: string } | null): string =>
  money === null ? "None" : `${money.currency} ${money.amount.replace(/\.\d+$/, "").replace(/\B(?=(\d{3})+(?!\d))/g, ",")}`;

export const isNegative = (value: Aud): boolean => value.startsWith("-");
export const minus = (value: Aud): Aud => (value === "0" ? "0" : value.startsWith("-") ? value.slice(1) : `-${value}`);
export const plus = (...values: Aud[]): Aud => String(values.reduce((total, value) => total + BigInt(value), 0n));
