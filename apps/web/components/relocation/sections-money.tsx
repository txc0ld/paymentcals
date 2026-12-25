"use client";

import { useId, useMemo, useState } from "react";
import { ToggleField } from "@paymentcalcs/calculation-ui";
import { CRITERIA, WEIGHT_PRESETS, rankPlaces, type Criterion, type StrategyId, type Weights } from "@paymentcalcs/engine-relocation";
import type { CompareRow, LeadersPayload, MainPayload, ScenarioPayload } from "../../lib/relocation/protocol";
import {
  CRITERION_COPY,
  PROFILE_COPY,
  SENSITIVITY_COPY,
  STRATEGY_COPY,
  TREATY_COPY,
  WEIGHT_PRESET_NAMES,
} from "../../lib/relocation/copy";
import { dollars, isNegative, percent, shortDollars, signedDollars } from "../../lib/relocation/format";
import { STRATEGY_IDS, type FormState } from "../../lib/relocation/state";
import { DataTable, DivergingBars, Note, Signed, Stat, StatGrid, SubHeading, quietButton, textLink } from "./parts";

type Change = (change: Partial<FormState>) => void;

function ConcessionToggle({ state, onChange }: { state: FormState; onChange: Change }) {
  const id = useId();
  return (
    <div className="max-w-xl">
      <ToggleField
        id={id}
        label="Use newcomer concessions in comparisons"
        description="Gives each country its lowest-tax concession. Each has conditions, so few people qualify for all of them."
        checked={state.compareConcessions}
        onChange={(compareConcessions) => onChange({ compareConcessions })}
      />
    </div>
  );
}

const pickButton = `text-left ${textLink}`;

/** Section 2A. */
export function ScenarioSection({
  data,
  payload,
  state,
  onChange,
  onStrategy,
}: {
  data: MainPayload;
  payload: ScenarioPayload;
  state: FormState;
  onChange: Change;
  onStrategy: (id: StrategyId) => void;
}) {
  const growth = (rate: string): string => `${Number(rate) * 100}%`;
  const [order, setOrder] = useState<StrategyId>("clean");
  const grid = [...payload.grid].sort((a, b) => Number(b.strategies[order]) - Number(a.strategies[order]));
  const spread = data.strategies.map((row) => Number(row.net));
  const topPlan = data.strategies[spread.indexOf(Math.max(...spread))]!;
  const ahead = payload.grid.filter((row) => !isNegative(row.strategies[order])).length;
  return (
    <>
      <StatGrid>
        <Stat name={`${STRATEGY_COPY[order].name}: ahead of staying`} value={`${ahead} of ${payload.grid.length}`} detail="Destinations with a result above zero" />
        <Stat name={`Highest plan for ${data.destination.name}`} value={STRATEGY_COPY[topPlan.id].name} detail={signedDollars(topPlan.net)} />
        <Stat name="With no pay abroad" value={shortDollars(payload.sensitivities.find((row) => row.id === "no-pay")!.net, true)} detail="Everything else unchanged" />
        <Stat name="If property grows 6%" value={shortDollars(payload.property.at(-1)!.net, true)} detail="Everything else unchanged" />
      </StatGrid>

      <DivergingBars
        title={`One change at a time: ${data.destination.name}`}
        rows={payload.sensitivities.map((row) => ({ id: row.id, name: SENSITIVITY_COPY[row.id].name, value: row.net, detail: SENSITIVITY_COPY[row.id].help }))}
        selected="base"
      />

      <div className="grid gap-4">
        <SubHeading>What Australian property does while you&apos;re away</SubHeading>
        <div className="grid gap-px border border-hairline bg-hairline @2xl:grid-cols-3">
          {payload.property.map((row) => {
            const active = Number(state.propertyGrowth) === Number(row.growth) * 100;
            return (
              <button
                key={row.growth}
                type="button"
                aria-pressed={active}
                onClick={() => onChange({ propertyGrowth: String(Number(row.growth) * 100) })}
                className={`grid gap-1 p-5 text-left focus-visible:z-10 focus-visible:outline-3 focus-visible:outline-offset-[-3px] focus-visible:outline-focus ${active ? "bg-ink text-canvas" : "bg-surface-2 hover:bg-surface"}`}
              >
                <span className="font-mono text-[10px] uppercase tracking-[0.16em]">Property grows {growth(row.growth)} a year</span>
                <span className="font-mono text-[20px] tabular-nums">{shortDollars(row.net, true)}</span>
                <span className="text-[12px] leading-4">
                  {row.ahead} of {payload.grid.length} destinations ahead of staying
                </span>
              </button>
            );
          })}
        </div>
        <Note>Growth before inflation. If you sell on leaving, you miss it. Pressing a card sets that rate for the whole calculator.</Note>
      </div>

      <div className="grid gap-4">
        <SubHeading>Every destination, every plan</SubHeading>
        <div className="flex flex-wrap items-end justify-between gap-4">
          <ConcessionToggle state={state} onChange={onChange} />
          <label className="grid gap-1.5 font-mono text-[11px] uppercase tracking-[0.14em] text-ink-2">
            Order by
            <select
              value={order}
              onChange={(event) => setOrder(event.target.value as StrategyId)}
              className="nexus-input min-h-11 bg-surface px-3 font-mono text-[14px] normal-case tracking-normal text-ink outline-none focus:border-focus"
            >
              {STRATEGY_IDS.map((id) => (
                <option key={id} value={id}>
                  {STRATEGY_COPY[id].name}
                </option>
              ))}
            </select>
          </label>
        </div>
        <DataTable
          caption="Result for every destination under each leaving plan"
          rows={grid}
          rowKey={(row) => row.code}
          selected={state.destination}
          csvName="leaving-australia-plans.csv"
          columns={[
            {
              id: "name",
              name: "Destination",
              value: (row) => row.name,
              cell: (row) => (
                <button type="button" className={pickButton} onClick={() => onChange({ destination: row.code, route: "", regime: "" })}>
                  {row.name}
                </button>
              ),
            },
            ...STRATEGY_IDS.map((id) => ({
              id,
              name: STRATEGY_COPY[id].name,
              numeric: true,
              value: (row: (typeof grid)[number]) => Number(row.strategies[id]),
              cell: (row: (typeof grid)[number]) => <Signed value={row.strategies[id]} />,
            })),
            ...payload.property.map((entry, index) => ({
              id: `growth-${entry.growth}`,
              name: `Property ${growth(entry.growth)}`,
              numeric: true,
              value: (row: (typeof grid)[number]) => Number(row.property[index]),
              cell: (row: (typeof grid)[number]) => <Signed value={row.property[index]!} />,
            })),
          ]}
        />
        <Note>The property columns use your own plan. Other countries use their first suitable way in, and pay counts only where that route allows work.</Note>
        <div className="flex flex-wrap gap-2">
          {STRATEGY_IDS.map((id) => (
            <button key={id} type="button" className={quietButton} onClick={() => onStrategy(id)}>
              Use {STRATEGY_COPY[id].name}
            </button>
          ))}
        </div>
      </div>
    </>
  );
}

const costOf = (row: CompareRow): number | null => {
  const { dailyCostRatio, rentRatio } = row.facts;
  // Rent and daily costs count equally.
  return dailyCostRatio === null || rentRatio === null ? null : (Number(dailyCostRatio) + Number(rentRatio)) / 2;
};

/** Section 5. */
export function RankingSection({ rows, state, onChange }: { rows: CompareRow[]; state: FormState; onChange: Change }) {
  const [weights, setWeights] = useState<Weights>({ ...WEIGHT_PRESETS.balanced });
  const [capitalLimit, setCapitalLimit] = useState("");
  const [treatyOnly, setTreatyOnly] = useState(false);
  const [aheadOnly, setAheadOnly] = useState(false);
  const [workOnly, setWorkOnly] = useState(false);
  const preset = (Object.keys(WEIGHT_PRESETS) as Array<keyof typeof WEIGHT_PRESETS>).find((id) => CRITERIA.every((key) => WEIGHT_PRESETS[id][key] === weights[key]));

  const { ranked, left } = useMemo(() => {
    const limit = capitalLimit.replace(/[$,\s]/g, "");
    const passes = rows.filter(
      (row) =>
        row.livingKnown &&
        (limit === "" || Number(row.capital) <= Number(limit)) &&
        (!treatyOnly || row.treaty === "in_force") &&
        (!aheadOnly || !isNegative(row.net)) &&
        (!workOnly || !row.noLocalWork),
    );
    const byCode = new Map(passes.map((row) => [row.code, row]));
    return {
      left: rows.filter((row) => !row.livingKnown).map((row) => row.name),
      ranked: rankPlaces(
        passes.map((row) => {
          const cost = costOf(row);
          return {
            code: row.code,
            raw: {
              money: Number(row.net),
              tax: Number(row.taxSaved),
              schools: row.schoolScore,
              ease: row.ease,
              treaty: row.treaty === "in_force" ? 100 : 0,
              living: cost === null ? null : -cost,
            },
          };
        }),
        weights,
      ).map((entry, index) => ({ ...entry, rank: index + 1, row: byCode.get(entry.code)! })),
    };
  }, [rows, weights, capitalLimit, treatyOnly, aheadOnly, workOnly]);

  const reasons = (criteria: Record<Criterion, number | null>): string => {
    const used = CRITERIA.filter((key) => weights[key] > 0 && criteria[key] !== null).sort((a, b) => criteria[b]! - criteria[a]!);
    if (used.length < 3) return "";
    return `Highest on ${CRITERION_COPY[used[0]!].name.toLowerCase()} and ${CRITERION_COPY[used[1]!].name.toLowerCase()}. Lowest on ${CRITERION_COPY[used.at(-1)!].name.toLowerCase()}.`;
  };

  return (
    <>
      <Note>
        This sorts places by weights you set. It doesn&apos;t know you, so treat it as a way to explore and not as advice. Scores compare only the places in the list, and a few points either way mean a tie.
      </Note>
      <div className="grid gap-6 @3xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <div className="grid content-start gap-4">
          <SubHeading>What matters to you</SubHeading>
          <div role="group" aria-label="Weight presets" className="flex flex-wrap gap-2">
            {(Object.keys(WEIGHT_PRESETS) as Array<keyof typeof WEIGHT_PRESETS>).map((id) => (
              <button key={id} type="button" aria-pressed={preset === id} onClick={() => setWeights({ ...WEIGHT_PRESETS[id] })} className={`${quietButton} ${preset === id ? "bg-ink! text-canvas!" : ""}`}>
                {WEIGHT_PRESET_NAMES[id]}
              </button>
            ))}
          </div>
          {CRITERIA.map((key) => (
            <label key={key} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4">
              <span className="text-[14px] text-ink">
                {CRITERION_COPY[key].name}
                <span className="block text-[12px] leading-4 text-ink-3">{CRITERION_COPY[key].help}</span>
              </span>
              <span className="font-mono text-[13px] tabular-nums text-ink-2">{weights[key] === 0 ? "Off" : `${weights[key]} of 5`}</span>
              <input
                type="range"
                min={0}
                max={5}
                step={1}
                value={weights[key]}
                aria-valuetext={weights[key] === 0 ? "Off" : `${weights[key]} of 5`}
                onChange={(event) => setWeights((previous) => ({ ...previous, [key]: Number(event.target.value) }))}
                className="col-span-2 h-11 w-full accent-[var(--pc-accent)] focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-focus"
              />
            </label>
          ))}
        </div>
        <div className="grid content-start gap-4">
          <SubHeading>Leave out</SubHeading>
          <label className="grid gap-1.5 font-mono text-[11px] uppercase tracking-[0.14em] text-ink-2">
            Places that tie up more than
            <input
              inputMode="numeric"
              value={capitalLimit}
              placeholder="No limit"
              onChange={(event) => setCapitalLimit(event.target.value)}
              className="nexus-input min-h-11 bg-surface px-3 font-mono text-[15px] tabular-nums tracking-normal text-ink outline-none focus:border-focus"
            />
          </label>
          <ToggleField id="la-treaty-only" label="Places with no tax treaty" checked={treatyOnly} onChange={setTreatyOnly} />
          <ToggleField id="la-ahead-only" label="Places where staying is ahead" checked={aheadOnly} onChange={setAheadOnly} />
          <ToggleField id="la-work-only" label="Routes with no local work" checked={workOnly} onChange={setWorkOnly} />
          <ConcessionToggle state={state} onChange={onChange} />
        </div>
      </div>
      {ranked.length === 0 ? (
        <p role="status" className="text-[14px] text-ink-2">
          Nothing is left with these filters. Loosen one to see places again.
        </p>
      ) : (
        <>
          <ol className="grid gap-px border border-hairline bg-hairline @2xl:grid-cols-3">
            {ranked.slice(0, 3).map((entry) => (
              <li key={entry.code} className="grid content-start gap-2 bg-surface-2 p-5">
                <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-ink-3">
                  Position {entry.rank}, score {Math.round(entry.score)}
                </span>
                <button type="button" className={`${pickButton} text-[18px] font-bold leading-6 text-ink`} onClick={() => onChange({ destination: entry.code, route: "", regime: "" })}>
                  {entry.row.name}
                </button>
                <span className="font-mono text-[14px] tabular-nums text-ink">{signedDollars(entry.row.net)}</span>
                <span className="text-[13px] leading-5 text-ink-3">{reasons(entry.criteria)}</span>
              </li>
            ))}
          </ol>
          <DataTable
            caption="All places in the ranking"
            rows={ranked}
            rowKey={(entry) => entry.code}
            selected={state.destination}
            sortable
            csvName="leaving-australia-ranking.csv"
            columns={[
              { id: "place", name: "Destination", value: (entry) => entry.row.name, cell: (entry) => entry.row.name },
              { id: "score", name: "Score", numeric: true, value: (entry) => Math.round(entry.score), cell: (entry) => Math.round(entry.score) },
              ...CRITERIA.map((key) => ({
                id: key,
                name: CRITERION_COPY[key].name,
                numeric: true,
                value: (entry: (typeof ranked)[number]) => (entry.criteria[key] === null ? -1 : Math.round(entry.criteria[key]!)),
                cell: (entry: (typeof ranked)[number]) => (entry.criteria[key] === null ? "No data" : Math.round(entry.criteria[key]!)),
              })),
              { id: "net", name: "Result", numeric: true, value: (entry) => Number(entry.row.net), cell: (entry) => <Signed value={entry.row.net} /> },
            ]}
          />
        </>
      )}
      {left.length > 0 ? <Note>Not ranked, because no rent or price level is published for them: {left.join(", ")}.</Note> : null}
    </>
  );
}

/** Section 6. */
export function CompareSection({ rows, state, onChange, data }: { rows: CompareRow[]; state: FormState; onChange: Change; data: MainPayload }) {
  const ordered = [...rows].sort((a, b) => Number(b.net) - Number(a.net));
  const pick = (destination: string) => onChange({ destination, route: "", regime: "" });
  const place = (row: CompareRow) => (
    <button type="button" className={pickButton} onClick={() => pick(row.code)}>
      {row.name}
    </button>
  );
  return (
    <>
      <ConcessionToggle state={state} onChange={onChange} />
      <DivergingBars
        title="Leaving compared with staying, same household everywhere"
        rows={ordered.map((row) => ({ id: row.code, name: row.livingKnown ? row.name : `${row.name} (living costs missing)`, value: row.net }))}
        selected={state.destination}
        onPick={pick}
      />
      <div className="grid gap-3">
        <SubHeading>Full comparison</SubHeading>
        <DataTable
          caption="Every destination compared for your household"
          rows={rows}
          rowKey={(row) => row.code}
          selected={state.destination}
          sortable
          initialSort={{ id: "net", descending: true }}
          csvName="leaving-australia-destinations.csv"
          columns={[
            { id: "name", name: "Destination", value: (row) => row.name, cell: place },
            { id: "net", name: "Result", numeric: true, value: (row) => Number(row.net), cell: (row) => <Signed value={row.net} /> },
            { id: "tax", name: "Tax, year 1", numeric: true, value: (row) => Number(row.firstYearTax), cell: (row) => dollars(row.firstYearTax) },
            { id: "saved", name: "Tax saved, year 1", numeric: true, value: (row) => Number(row.taxSaved), cell: (row) => signedDollars(row.taxSaved) },
            { id: "yearly", name: "Yearly cash", numeric: true, value: (row) => Number(row.averageBenefit), cell: (row) => signedDollars(row.averageBenefit) },
            { id: "upfront", name: "Cost of leaving", numeric: true, value: (row) => Number(row.upfrontCost), cell: (row) => dollars(row.upfrontCost) },
            { id: "capital", name: "Capital tied up", numeric: true, value: (row) => Number(row.capital), cell: (row) => (row.capital === "0" ? "None" : dollars(row.capital)) },
            { id: "ahead", name: "Ahead from", numeric: true, value: (row) => row.breakEvenYear ?? 999, cell: (row) => (row.breakEvenYear === null ? "Not reached" : `Year ${row.breakEvenYear}`) },
            { id: "treaty", name: "Treaty", value: (row) => TREATY_COPY[row.treaty]!, cell: (row) => TREATY_COPY[row.treaty]! },
            { id: "route", name: "Way in", value: (row) => row.routeName, cell: (row) => <span className="block min-w-40">{row.regime ? `${row.routeName}, ${row.regime}` : row.routeName}</span> },
          ]}
        />
      </div>
      <div className="grid gap-3">
        <SubHeading>Rent and prices against Sydney</SubHeading>
        <DataTable
          caption="Rent and day-to-day prices against Sydney"
          rows={[
            { code: "au", name: "Sydney", facts: data.sydney },
            ...rows.map((row) => ({ code: row.code, name: row.name, facts: row.facts })),
          ]}
          rowKey={(row) => row.code}
          selected={state.destination}
          sortable
          csvName="leaving-australia-living-costs.csv"
          columns={[
            { id: "name", name: "Place", value: (row) => row.name, cell: (row) => row.name },
            { id: "city", name: "Priced in", value: (row) => row.facts.dailyCostPlace, cell: (row) => row.facts.dailyCostPlace || "None" },
            { id: "rent", name: "Family home, a year", numeric: true, value: (row) => Number(row.facts.familyRent ?? -1), cell: (row) => (row.facts.familyRent ? dollars(row.facts.familyRent) : "No data") },
            { id: "ratio", name: "Rent", numeric: true, value: (row) => Number(row.facts.rentRatio ?? -1), cell: (row) => (row.facts.rentRatio ? percent(Number(row.facts.rentRatio)) : "No data") },
            { id: "daily", name: "Day-to-day prices", numeric: true, value: (row) => Number(row.facts.dailyCostRatio ?? -1), cell: (row) => (row.facts.dailyCostRatio ? percent(Number(row.facts.dailyCostRatio)) : "No data") },
            { id: "basis", name: "Rent source", value: (row) => RENT_BASIS[row.facts.familyRentBasis] ?? "", cell: (row) => <span className="block min-w-44">{RENT_BASIS[row.facts.familyRentBasis]}</span> },
          ]}
        />
        <Note>
          Rents come from housing allowances the United States government sets for its own staff and families. They describe a good standard of home, not an average one. Where no allowance is published, rent is scaled from Sydney using general price levels, which is much less certain.
        </Note>
      </div>
    </>
  );
}

const RENT_BASIS: Record<string, string> = {
  us_quarters_allowance: "US housing allowance",
  us_fair_market_rent: "US fair market rent",
  scaled_from_sydney: "Estimate from price levels",
  none: "No figure found",
};

/** Section 10. */
export function LeadersSection({ payload, onUse }: { payload: LeadersPayload; onUse: (code: string, profile: LeadersPayload["rows"][number]["profile"], strategy: StrategyId) => void }) {
  return (
    <>
      <Note>
        The three highest results for each sample household and plan, on money alone over 10 years. It uses the sample figures and not yours. Schools, visas, family and how sure the figures are don&apos;t count here.
      </Note>
      <DataTable
        caption="Highest results for each sample household and leaving plan"
        rows={payload.rows}
        rowKey={(row) => `${row.profile}-${row.strategy}`}
        csvName="leaving-australia-highest-results.csv"
        columns={[
          {
            id: "household",
            name: "Household and plan",
            value: (row) => `${PROFILE_COPY[row.profile].name}, ${STRATEGY_COPY[row.strategy].name}`,
            cell: (row) => (
              <span className="grid">
                <span className="font-bold">{PROFILE_COPY[row.profile].name}</span>
                <span className="text-[12px] text-ink-3">{STRATEGY_COPY[row.strategy].name}</span>
              </span>
            ),
          },
          ...[0, 1, 2].map((index) => ({
            id: `top-${index}`,
            name: ["Highest", "Second", "Third"][index]!,
            value: (row: LeadersPayload["rows"][number]) => (row.top[index] ? `${row.top[index].name} ${row.top[index].net}` : ""),
            cell: (row: LeadersPayload["rows"][number]) => {
              const entry = row.top[index];
              if (!entry) return "";
              return (
                <span className="grid min-w-36">
                  <button type="button" className={`${pickButton} text-ink`} onClick={() => onUse(entry.code, row.profile, row.strategy)}>
                    {entry.name}
                  </button>
                  <span className="font-mono text-[12px] tabular-nums">{shortDollars(entry.net, true)}</span>
                </span>
              );
            },
          })),
          { id: "ahead", name: "Ahead of staying", numeric: true, value: (row) => row.ahead, cell: (row) => `${row.ahead} of ${payload.total}` },
        ]}
      />
    </>
  );
}
