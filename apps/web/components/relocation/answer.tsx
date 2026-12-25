"use client";

import dynamic from "next/dynamic";
import { moneyFromDecimalString } from "@paymentcalcs/calculation-core";
import { PrimaryResult } from "@paymentcalcs/calculation-ui";
import type { StrategyId } from "@paymentcalcs/engine-relocation";
import type { MainPayload, SYear } from "../../lib/relocation/protocol";
import { COMPONENT_COPY, COMPONENT_ORDER, ITEM_NAMES, STRATEGY_COPY, TREATMENTS, flagText } from "../../lib/relocation/copy";
import { dollars, isNegative, minus, monthLabel, plus, shortDollars, signedDollars } from "../../lib/relocation/format";
import { DataTable, DivergingBars, Fold, Note, Signed, Stat, StatGrid, SubHeading, quietButton } from "./parts";

const PositionChart = dynamic(() => import("./position-chart-inner"), {
  ssr: false,
  loading: () => <div className="grid h-72 place-items-center text-[13px] text-ink-3">Loading chart…</div>,
});

const passportLabel = (data: MainPayload): string => {
  const { yearsToCitizenshipMin: low, yearsToCitizenshipMax: high } = data.destination.settlement;
  if (low === null) return "No set path";
  return high === null || high === low ? `at least ${low} years` : `${low} to ${high} years`;
};

/** The headline and the four parts that lead to it. Sits beside the inputs. */
export function AnswerSummary({ data, years, strategy, stale }: { data: MainPayload; years: string; strategy: StrategyId | "custom"; stale: boolean }) {
  const { result, destination } = data;
  const ahead = !isNegative(result.net);
  const last = result.years.at(-1)!;
  return (
    <div className={`grid min-w-0 gap-5 transition-opacity ${stale ? "opacity-50" : ""}`} aria-busy={stale}>
      <PrimaryResult
        label={`Leaving compared with staying, after ${years} years`}
        amount={moneyFromDecimalString("AUD", result.net, 0)}
        qualifier={`${ahead ? "More" : "Less"} net wealth at the end in ${destination.name} than in Sydney, in today's dollars. ${STRATEGY_COPY[strategy].name} plan, with everything ${result.closing.staySellingCosts === "0" && result.closing.stayTax === "0" ? "valued before tax" : "sold and taxed"} on both sides in ${monthLabel(last.endsIn)}.`}
      />
      <StatGrid>
        <Stat name="Cost of leaving" value={dollars(result.upfrontCost)} detail={`${result.upfrontShare}% of what you own: tax, selling and moving costs`} />
        <Stat
          name="Yearly cash difference"
          value={signedDollars(result.averageBenefit)}
          detail="Average over the period, before asset growth"
          tone={isNegative(result.averageBenefit) ? "bad" : "good"}
        />
        <Stat
          name="Ahead from"
          value={result.breakEvenYear === null ? "Not reached" : `Year ${result.breakEvenYear}`}
          detail={result.breakEvenYear === null ? `Staying is ahead after ${years} years` : "If both sides sold up that year, or any later one"}
        />
        <Stat name="Tax in year 1" value={shortDollars(result.years[0]!.leaveTax)} detail={`Against ${shortDollars(result.years[0]!.stayTax)} in Australia`} />
      </StatGrid>
      {result.flags.length > 0 ? (
        <div className="grid gap-3">
          <SubHeading>Check these first</SubHeading>
          <ul className="grid gap-3">
            {result.flags.map((flag) => {
              const text = flagText(flag, destination.name, result.homeTaxAtRisk ? dollars(result.homeTaxAtRisk) : null);
              return (
                <li key={flag} className="grid gap-1 border-l-2 border-warn pl-3">
                  <span className="text-[14px] font-bold leading-5 text-ink">{text.title}</span>
                  <span className="text-[13px] leading-5 text-ink-2">{text.body}</span>
                </li>
              );
            })}
          </ul>
        </div>
      ) : null}
    </div>
  );
}

function yearLines(row: SYear, place: string): Array<{ id: string; name: string; leave: string; stay: string | null }> {
  return [
    { id: "destination", name: `Tax in ${place}`, leave: row.destinationTax, stay: "0" },
    { id: "australia", name: "Australian income tax", leave: row.australianTax, stay: null },
    { id: "land", name: "Land tax", leave: row.landTax, stay: null },
  ];
}

/** Section 2: how the answer is made up, year by year and plan by plan. */
export function AnswerDetail({ data, onStrategy, strategy }: { data: MainPayload; strategy: StrategyId | "custom"; onStrategy: (id: StrategyId) => void }) {
  const { result, destination, strategies } = data;
  const first = result.years[0]!;
  const colours: Array<{ stroke: string; dash?: string; width: number }> = [
    { stroke: "var(--pc-accent)", width: 3 },
    { stroke: "var(--pc-text)", width: 2 },
    { stroke: "var(--pc-text)", dash: "7 4", width: 2 },
    { stroke: "var(--pc-text-tertiary)", dash: "2 3", width: 2 },
  ];
  return (
    <>
      <div className="grid gap-8 @4xl:grid-cols-2">
        <div className="grid min-w-0 content-start gap-4">
          <DivergingBars
            title="How the result adds up"
            rows={[
              ...COMPONENT_ORDER.filter((id) => result.components[id] !== "0").map((id) => ({ id, name: COMPONENT_COPY[id].name, value: result.components[id] })),
              { id: "net", name: "Result", value: result.net },
            ]}
            selected="net"
          />
          <Fold title="What each part means">
            <dl className="grid gap-3">
              {COMPONENT_ORDER.map((id) => (
                <div key={id} className="grid gap-0.5">
                  <dt className="text-[13px] font-bold text-ink">
                    {COMPONENT_COPY[id].name} <span className="font-mono font-normal tabular-nums">{signedDollars(result.components[id])}</span>
                  </dt>
                  <dd className="text-[13px] leading-5 text-ink-3">{COMPONENT_COPY[id].help}</dd>
                </div>
              ))}
            </dl>
          </Fold>
        </div>
        <figure aria-label="Leaving against staying, year by year" className="grid min-w-0 content-start gap-3">
          <figcaption className="font-mono text-[10px] uppercase tracking-[0.16em] text-ink-3">Position against staying, if both sold up that year</figcaption>
          <PositionChart
            summary={`Line chart of four leaving plans over ${result.years.length} years. The figures are in the plans table and the year table below.`}
            series={strategies.map((row, index) => ({ id: row.id, name: STRATEGY_COPY[row.id].name, values: row.positions, ...colours[index]! }))}
          />
          <ul className="flex flex-wrap gap-x-5 gap-y-2">
            {strategies.map((row, index) => (
              <li key={row.id} className="flex items-center gap-2 text-[12px] text-ink-2">
                <svg aria-hidden="true" width="26" height="6">
                  <line x1="0" x2="26" y1="3" y2="3" stroke={colours[index]!.stroke} strokeWidth={colours[index]!.width} strokeDasharray={colours[index]!.dash} />
                </svg>
                {STRATEGY_COPY[row.id].name}
              </li>
            ))}
          </ul>
        </figure>
      </div>

      <div className="grid min-w-0 gap-3">
        <SubHeading>Four ways to leave</SubHeading>
        <DataTable
          caption="The four leaving plans compared"
          rows={strategies}
          rowKey={(row) => row.id}
          selected={strategy}
          columns={[
            {
              id: "plan",
              name: "Plan",
              value: (row) => STRATEGY_COPY[row.id].name,
              cell: (row) => (
                <span className="grid gap-1">
                  <span className="font-bold">{STRATEGY_COPY[row.id].name}</span>
                  <span className="min-w-48 text-[12px] leading-4 text-ink-3">{STRATEGY_COPY[row.id].summary}</span>
                </span>
              ),
            },
            { id: "net", name: "Result", numeric: true, value: (row) => Number(row.net), cell: (row) => <Signed value={row.net} /> },
            { id: "exit", name: "Tax on leaving", numeric: true, value: (row) => Number(row.exitTax), cell: (row) => dollars(row.exitTax) },
            { id: "yearly", name: "Yearly cash", numeric: true, value: (row) => Number(row.averageBenefit), cell: (row) => signedDollars(row.averageBenefit) },
            { id: "closing", name: "Final sales", numeric: true, value: (row) => Number(row.closing), cell: (row) => signedDollars(row.closing) },
            {
              id: "use",
              name: "Use it",
              value: () => "",
              cell: (row) =>
                row.id === strategy ? (
                  <span className="text-[12px] text-ink-3">In use</span>
                ) : (
                  <button type="button" className={quietButton} onClick={() => onStrategy(row.id)}>
                    Use<span className="sr-only"> the {STRATEGY_COPY[row.id].name} plan</span>
                  </button>
                ),
            },
          ]}
        />
        <Note>All four use your destination, years and growth rates, and all four sell everything at the end on both sides.</Note>
      </div>

      <div className="grid gap-4 @3xl:grid-cols-2">
        <Fold title="Cost of leaving, item by item" badge={dollars(result.upfrontCost)} defaultOpen>
          <DataTable
            caption="Cost of leaving"
            rows={[
              ...result.exitItems.filter((item) => item.tax !== "0" || item.sellingCosts !== "0" || item.treatment === "exempt-sale").map((item) => ({
                id: item.id as string,
                name: ITEM_NAMES[item.id],
                detail: TREATMENTS[item.treatment],
                cost: plus(item.tax, item.sellingCosts),
              })),
              { id: "route", name: "Visa and route fees", detail: data.routes.find((route) => route.id === data.routeId)?.name ?? "", cost: result.setup.routeFees },
              { id: "relocation", name: "Relocation and advice", detail: "Your entry", cost: result.setup.relocation },
            ]}
            rowKey={(row) => row.id}
            columns={[
              { id: "item", name: "Item", value: (row) => row.name, cell: (row) => (<span className="grid gap-0.5"><span>{row.name}</span><span className="text-[12px] leading-4 text-ink-3">{row.detail}</span></span>) },
              { id: "cost", name: "Cost", numeric: true, value: (row) => Number(row.cost), cell: (row) => dollars(row.cost) },
            ]}
          />
          {Number(result.setup.capital) > 0 ? <Note>The route also ties up {dollars(result.setup.capital)}. It stays yours, so it isn&apos;t a cost here.</Note> : null}
          {result.closing.stayTax !== "0" ? (
            <Note>Staying and selling at the end would cost {dollars(result.closing.stayTax)} in tax, so much of the tax on leaving is brought forward and not extra.</Note>
          ) : null}
        </Fold>
        <Fold title="First year, line by line" badge={`${signedDollars(first.benefit)}`} defaultOpen>
          <DataTable
            caption="First year after leaving"
            rows={[
              ...yearLines(first, destination.name).map((line) => ({ id: line.id, name: line.name, value: minus(line.leave) })),
              { id: "stay", name: "Tax you would pay in Australia", value: first.stayTax },
              { id: "work", name: "Change in pay", value: first.workIncome },
              { id: "invest", name: "Change in investment income", value: first.investmentIncome },
              { id: "living", name: "Change in living costs", value: first.livingCosts },
              ...(first.lockedCapital !== "0" ? [{ id: "locked", name: "Cost of locked capital", value: first.lockedCapital }] : []),
              { id: "total", name: "Difference in year 1", value: first.benefit },
            ]}
            rowKey={(row) => row.id}
            selected="total"
            columns={[
              { id: "line", name: "Line", value: (row) => row.name, cell: (row) => row.name },
              { id: "amount", name: "Leaving less staying", numeric: true, value: (row) => Number(row.value), cell: (row) => signedDollars(row.value) },
            ]}
          />
          {result.living.stay.spending !== "0" ? (
            <DataTable
              caption="Living costs in the first year"
              rows={(["housing", "spending", "school", "university"] as const).filter((key) => result.living.stay[key] !== "0" || result.living.leave[key] !== "0")}
              rowKey={(key) => key}
              columns={[
                { id: "cost", name: "Living cost", value: (key) => key, cell: (key) => ({ housing: "Rent", spending: "Spending", school: "School fees", university: "University" })[key] },
                { id: "stay", name: "Sydney", numeric: true, value: (key) => Number(result.living.stay[key]), cell: (key) => dollars(result.living.stay[key]) },
                { id: "leave", name: destination.name, numeric: true, value: (key) => Number(result.living.leave[key]), cell: (key) => dollars(result.living.leave[key]) },
              ]}
            />
          ) : null}
        </Fold>
      </div>

      <div className="grid min-w-0 gap-3">
        <SubHeading>Year by year</SubHeading>
        <DataTable
          caption="Year by year"
          rows={result.years}
          rowKey={(row) => String(row.year)}
          csvName="leaving-australia-years.csv"
          columns={[
            { id: "year", name: "Year", value: (row) => row.year, cell: (row) => (<span className="grid"><span>{row.year}</span><span className="whitespace-nowrap text-[12px] text-ink-3">to {monthLabel(row.endsIn)}</span></span>) },
            ...(result.years.some((row) => row.regime)
              ? [{ id: "regime", name: "Tax rules abroad", value: (row: SYear) => row.regime ?? "Ordinary", cell: (row: SYear) => row.regime ?? "Ordinary" }]
              : []),
            { id: "stay", name: "Tax staying", numeric: true, value: (row) => Number(row.stayTax), cell: (row) => dollars(row.stayTax) },
            { id: "leave", name: "Tax leaving", numeric: true, value: (row) => Number(row.leaveTax), cell: (row) => dollars(row.leaveTax) },
            { id: "living", name: "Living costs", numeric: true, value: (row) => Number(row.livingCosts), cell: (row) => signedDollars(row.livingCosts) },
            { id: "benefit", name: "Cash difference", numeric: true, value: (row) => Number(row.benefit), cell: (row) => signedDollars(row.benefit) },
            { id: "position", name: "Position", numeric: true, value: (row) => Number(row.position), cell: (row) => <Signed value={row.position} /> },
          ]}
        />
        <Note>
          Position is the difference in net wealth if both households sold up at the end of that year. Time to citizenship in {destination.name}: {passportLabel(data).toLowerCase()}.
        </Note>
      </div>
    </>
  );
}
