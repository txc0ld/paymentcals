"use client";

import { useId, useState, type ReactNode } from "react";
import { downloadCsv, toCsv } from "@paymentcalcs/calculation-ui";
import type { Aud } from "../../lib/relocation/protocol";
import { isNegative, shortDollars, signedDollars } from "../../lib/relocation/format";

export const quietButton =
  "nexus-quiet-button no-print inline-flex min-h-11 w-fit items-center px-4 font-mono text-[10px] uppercase tracking-[0.14em] text-ink-2 hover:text-ink focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-focus disabled:cursor-not-allowed disabled:opacity-40";
export const textLink =
  "underline decoration-hairline-strong underline-offset-2 hover:decoration-current focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-focus";
const label = "font-mono text-[10px] uppercase tracking-[0.16em] text-ink-3";

export function SubHeading({ children }: { children: ReactNode }) {
  return <h3 className="font-mono text-[11px] uppercase tracking-[0.16em] text-[var(--pc-accent-text)]">{children}</h3>;
}

export function Note({ children }: { children: ReactNode }) {
  return <p className="max-w-[72ch] text-[13px] leading-5 text-ink-3">{children}</p>;
}

/**
 * Numbered page section. Closed ones show a one-line summary and don't render
 * their contents, so heavy comparisons run only when someone opens them.
 */
export function Section({
  id,
  number,
  title,
  summary,
  open,
  onToggle,
  children,
}: {
  id: string;
  number: string;
  title: string;
  summary: string;
  open: boolean;
  onToggle: () => void;
  children: ReactNode;
}) {
  const bodyId = useId();
  return (
    <section id={id} aria-labelledby={`${id}-title`} className="nexus-panel min-w-0 scroll-mt-28">
      <h2 id={`${id}-title`} className="m-0">
        <button
          type="button"
          aria-expanded={open}
          aria-controls={bodyId}
          onClick={onToggle}
          className="grid min-h-16 w-full grid-cols-[auto_1fr_auto] items-center gap-x-4 px-5 py-4 text-left focus-visible:outline-3 focus-visible:outline-offset-[-3px] focus-visible:outline-focus md:px-8"
        >
          <span aria-hidden="true" className="font-mono text-[12px] tabular-nums text-ink-3">
            {number}
          </span>
          <span className="grid min-w-0 gap-1">
            <span className="text-[18px] font-bold leading-6 tracking-tight text-ink md:text-[20px]">{title}</span>
            <span className="text-[13px] font-normal normal-case leading-5 tracking-normal text-ink-3">{summary}</span>
          </span>
          <span aria-hidden="true" className="font-mono text-[18px] leading-none text-ink-3">
            {open ? "−" : "+"}
          </span>
        </button>
      </h2>
      <div id={bodyId} hidden={!open}>
        {open ? <div className="@container grid min-w-0 gap-8 border-t border-hairline px-5 py-6 md:px-8 md:py-8">{children}</div> : null}
      </div>
    </section>
  );
}

export function Stat({ name, value, detail, tone }: { name: string; value: string; detail?: ReactNode; tone?: "good" | "bad" }) {
  return (
    <div className="grid min-w-0 content-start gap-1 bg-surface-2 p-4 @md:p-5">
      <span className={label}>{name}</span>
      <span
        className={`break-words font-mono text-[20px] tabular-nums ${tone === "good" ? "text-positive" : tone === "bad" ? "text-error" : "text-ink"}`}
      >
        {value}
      </span>
      {detail ? <span className="text-[12px] leading-4 text-ink-3">{detail}</span> : null}
    </div>
  );
}

export function StatGrid({ children }: { children: ReactNode }) {
  return <div className="grid gap-px border border-hairline bg-hairline @md:grid-cols-2 @3xl:grid-cols-4">{children}</div>;
}

export interface Column<Row> {
  id: string;
  name: string;
  /** Numbers align right in the mono face. */
  numeric?: boolean;
  cell: (row: Row) => ReactNode;
  /** Plain value for sorting and CSV. */
  value: (row: Row) => string | number;
}

/** Scrollable table with optional column sorting and CSV export. */
export function DataTable<Row>({
  caption,
  columns,
  rows,
  rowKey,
  selected,
  sortable = false,
  initialSort,
  csvName,
}: {
  caption: string;
  columns: Column<Row>[];
  rows: Row[];
  rowKey: (row: Row) => string;
  selected?: string | undefined;
  sortable?: boolean;
  initialSort?: { id: string; descending: boolean };
  csvName?: string;
}) {
  const [sort, setSort] = useState(initialSort ?? null);
  const column = sort ? columns.find((entry) => entry.id === sort.id) : undefined;
  const ordered = column
    ? [...rows].sort((a, b) => {
        const left = column.value(a);
        const right = column.value(b);
        const order = typeof left === "number" && typeof right === "number" ? left - right : String(left).localeCompare(String(right));
        return sort!.descending ? -order : order;
      })
    : rows;
  return (
    <div className="grid min-w-0 gap-3">
      <div
        role="region"
        aria-label={caption}
        tabIndex={0}
        className="relative min-w-0 overflow-x-auto border border-hairline focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-focus"
      >
        <table className="nexus-table w-full border-collapse text-left">
          <caption className="sr-only">{caption}</caption>
          <thead>
            <tr className="border-b border-hairline font-mono text-[10px] uppercase tracking-[0.12em] text-ink-3">
              {columns.map((entry, index) => {
                const active = sort?.id === entry.id;
                return (
                  <th
                    key={entry.id}
                    scope="col"
                    {...(sortable ? { "aria-sort": active ? (sort!.descending ? "descending" : "ascending") : "none" } as const : {})}
                    className={`whitespace-nowrap px-3 font-normal ${entry.numeric ? "text-right" : ""} ${sortable ? "py-0" : "py-3"} ${index === 0 ? "sticky left-0 bg-surface-2 sm:static" : ""}`}
                  >
                    {sortable ? (
                      <button
                        type="button"
                        onClick={() => setSort({ id: entry.id, descending: active ? !sort!.descending : Boolean(entry.numeric) })}
                        className={`inline-flex min-h-11 items-center gap-1 uppercase tracking-[0.12em] hover:text-ink focus-visible:outline-3 focus-visible:outline-offset-[-3px] focus-visible:outline-focus ${active ? "text-ink" : ""}`}
                      >
                        {entry.name}
                        <span aria-hidden="true">{active ? (sort!.descending ? "↓" : "↑") : ""}</span>
                      </button>
                    ) : (
                      entry.name
                    )}
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {ordered.map((row) => {
              const key = rowKey(row);
              return (
                <tr key={key} aria-current={key === selected ? "true" : undefined} className={`border-b border-hairline last:border-b-0 ${key === selected ? "bg-surface-2" : ""}`}>
                  {columns.map((entry, index) => {
                    const className = `px-3 py-2.5 align-top text-[13px] leading-5 ${
                      entry.numeric ? "whitespace-nowrap text-right font-mono tabular-nums text-ink" : "text-ink-2"
                    } ${index === 0 ? "sticky left-0 min-w-32 max-w-44 bg-surface-2 text-ink sm:static sm:max-w-none" : ""}`;
                    return index === 0 ? (
                      <th key={entry.id} scope="row" className={`${className} font-normal`}>
                        {entry.cell(row)}
                      </th>
                    ) : (
                      <td key={entry.id} className={className}>
                        {entry.cell(row)}
                      </td>
                    );
                  })}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {csvName ? (
        <button
          type="button"
          className={quietButton}
          onClick={() => downloadCsv(csvName, toCsv(columns.map((entry) => entry.name), ordered.map((row) => columns.map((entry) => entry.value(row)))))}
        >
          Download table (CSV)
        </button>
      ) : null}
    </div>
  );
}

/** Plus and minus bars around a shared zero line. Values are written out too. */
export function DivergingBars({
  title,
  rows,
  selected,
  onPick,
}: {
  title: string;
  rows: Array<{ id: string; name: string; value: Aud; detail?: string }>;
  selected?: string | undefined;
  onPick?: (id: string) => void;
}) {
  const values = rows.map((row) => Number(row.value));
  const low = Math.min(0, ...values);
  const high = Math.max(0, ...values);
  const span = high - low || 1;
  const zero = ((0 - low) / span) * 100;
  return (
    <figure aria-label={title} className="grid min-w-0 gap-3">
      <figcaption className={label}>{title}</figcaption>
      <ul className="grid min-w-0 gap-1">
        {rows.map((row) => {
          const value = Number(row.value);
          const width = (Math.abs(value) / span) * 100;
          const name = (
            <span className={`min-w-0 truncate text-[13px] ${row.id === selected ? "font-bold text-ink" : "text-ink-2"}`} title={row.name}>
              {row.name}
            </span>
          );
          return (
            <li key={row.id} className="grid min-w-0 grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1 py-1 @lg:grid-cols-[minmax(7rem,13rem)_minmax(0,1fr)_6rem]">
              {onPick ? (
                <button
                  type="button"
                  onClick={() => onPick(row.id)}
                  className="flex min-h-6 min-w-0 items-center text-left hover:underline focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-focus"
                >
                  {name}
                </button>
              ) : (
                name
              )}
              <span className="text-right font-mono text-[13px] tabular-nums text-ink @lg:order-3">{shortDollars(row.value, true)}</span>
              <span aria-hidden="true" className="relative col-span-2 h-3 bg-surface-2 @lg:order-2 @lg:col-span-1">
                <span
                  className={`absolute inset-y-0 ${value < 0 ? "bg-ink-3" : "bg-accent"}`}
                  style={{ left: `${value < 0 ? zero - width : zero}%`, width: `${width}%` }}
                />
                <span className="absolute inset-y-[-2px] w-px bg-ink" style={{ left: `${zero}%` }} />
              </span>
              {row.detail ? <span className="col-span-2 text-[12px] leading-4 text-ink-3 @lg:order-4 @lg:col-span-3">{row.detail}</span> : null}
            </li>
          );
        })}
      </ul>
    </figure>
  );
}

/** Signed dollar text; the sign carries the meaning, colour only supports it. */
export function Signed({ value }: { value: Aud }) {
  return <span className={isNegative(value) ? "text-ink-2" : value === "0" ? "text-ink-2" : "text-positive"}>{signedDollars(value)}</span>;
}

export function Loading({ what }: { what: string }) {
  return (
    <p role="status" className="grid min-h-24 place-items-center text-[13px] text-ink-3">
      Working out {what}…
    </p>
  );
}

export function Fact({ name, children }: { name: string; children: ReactNode }) {
  return (
    <div className="grid min-w-0 content-start gap-1">
      <dt className={label}>{name}</dt>
      <dd className="text-[14px] leading-6 text-ink-2">{children}</dd>
    </div>
  );
}

/** Small folded panel inside a section. */
export function Fold({ title, badge, children, defaultOpen = false }: { title: string; badge?: string | undefined; children: ReactNode; defaultOpen?: boolean }) {
  return (
    <details className="nexus-panel-soft group min-w-0" open={defaultOpen}>
      <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-4 px-4 py-3 focus-visible:outline-3 focus-visible:outline-offset-[-3px] focus-visible:outline-focus md:px-5">
        <span className="min-w-0 text-[14px] font-bold leading-5 text-ink">{title}</span>
        <span className="flex shrink-0 items-center gap-3">
          {badge ? <span className="text-right font-mono text-[11px] text-ink-3">{badge}</span> : null}
          <span aria-hidden="true" className="font-mono text-[14px] leading-none text-ink-3">
            <span className="group-open:hidden">+</span>
            <span className="hidden group-open:inline">−</span>
          </span>
        </span>
      </summary>
      <div className="grid min-w-0 gap-4 px-4 pb-5 md:px-5">{children}</div>
    </details>
  );
}

export function BulletList({ items }: { items: string[] }) {
  return (
    <ul className="grid gap-2">
      {items.map((item) => (
        <li key={item} className="border-l border-hairline-strong pl-3 text-[13px] leading-5 text-ink-2">
          {item}
        </li>
      ))}
    </ul>
  );
}

const CONFIDENCE = {
  primary: "Official source",
  secondary: "Professional summary",
  unverified: "Not confirmed",
} as const;

export function Confidence({ level }: { level: keyof typeof CONFIDENCE }) {
  return (
    <span className={`nexus-badge inline-flex w-fit items-center px-2 py-0.5 font-mono text-[10px] uppercase tracking-[0.1em] ${level === "unverified" ? "border-warn text-warn" : "text-ink-3"}`}>
      {CONFIDENCE[level]}
    </span>
  );
}
export const confidenceName = (level: keyof typeof CONFIDENCE): string => CONFIDENCE[level];
