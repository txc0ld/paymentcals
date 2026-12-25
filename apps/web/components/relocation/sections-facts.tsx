"use client";

import { useMemo, useState } from "react";
import { ToggleField } from "@paymentcalcs/calculation-ui";
import type { SourceRecordV1 } from "@paymentcalcs/calculation-core";
import { EASE_POINTS, PASSPORT_POINTS, type IncomeMix } from "@paymentcalcs/engine-relocation";
import type { DestinationRules, InvestmentTreatment } from "@paymentcalcs/rules-relocation";
import type { CompareRow, MainPayload, MixRow } from "../../lib/relocation/protocol";
import { ASSUMPTIONS, AUSTRALIAN_RULES, DUAL_COPY, ITEM_NAMES, LAW_CHANGES, NOT_COVERED, TREATMENTS, TREATY_COPY } from "../../lib/relocation/copy";
import { dollars, localMoney, percent, ratePercent, shortDollars, signedDollars } from "../../lib/relocation/format";
import type { FormState } from "../../lib/relocation/state";
import { NumberField } from "../breadth/advanced-group";
import { BulletList, Confidence, DataTable, Fact, Fold, Note, Signed, Stat, StatGrid, SubHeading, confidenceName, textLink } from "./parts";

type Change = (change: Partial<FormState>) => void;

function Sources({ ids, from }: { ids: string[]; from: SourceRecordV1[] }) {
  const found = ids.flatMap((id) => from.filter((source) => source.sourceId === id).slice(0, 1));
  if (found.length === 0) return null;
  return (
    <p className="text-[12px] leading-5 text-ink-3">
      {found.length === 1 ? "Source: " : "Sources: "}
      {found.map((source, index) => (
        <span key={source.sourceId}>
          {index > 0 ? "; " : ""}
          <a href={source.url} target="_blank" rel="noopener noreferrer" className={textLink}>
            {source.authority}, {source.title}
          </a>
        </span>
      ))}
    </p>
  );
}

/** Section 3. */
export function AustralianExitSection({ data }: { data: MainPayload }) {
  const { result, australianSources } = data;
  return (
    <>
      <StatGrid>
        <Stat name="Tax on leaving" value={dollars(result.exitTax)} detail="Extra tax in the year you leave" />
        <Stat name="Australian tax at the end" value={dollars(result.closing.leaveAustralianTax)} detail="On what stays in the Australian net" />
        <Stat name="Held back at settlement" value={dollars(result.closing.withheldAtSettlement)} detail="15% of property sold from abroad, credited later" />
        <Stat name="If you stayed and sold at the end" value={dollars(result.closing.stayTax)} detail="Australian tax on the same assets" />
      </StatGrid>
      <DataTable
        caption="How each asset is treated when you leave"
        rows={result.exitItems}
        rowKey={(item) => item.id}
        csvName="leaving-australia-exit-tax.csv"
        columns={[
          { id: "asset", name: "Asset", value: (item) => ITEM_NAMES[item.id], cell: (item) => ITEM_NAMES[item.id] },
          { id: "treatment", name: "What happens", value: (item) => TREATMENTS[item.treatment], cell: (item) => <span className="block min-w-44">{TREATMENTS[item.treatment]}</span> },
          { id: "value", name: "Value on leaving", numeric: true, value: (item) => Number(item.value), cell: (item) => dollars(item.value) },
          { id: "earlier", name: "Gain to June 2027", numeric: true, value: (item) => Number(item.earlierGain), cell: (item) => dollars(item.earlierGain) },
          { id: "later", name: "Later gain", numeric: true, value: (item) => Number(item.laterGain), cell: (item) => dollars(item.laterGain) },
          { id: "tax", name: "Tax now", numeric: true, value: (item) => Number(item.tax), cell: (item) => dollars(item.tax) },
          { id: "selling", name: "Selling costs", numeric: true, value: (item) => Number(item.sellingCosts), cell: (item) => dollars(item.sellingCosts) },
        ]}
      />
      <Note>
        Gains show only where tax is due now, before the discount. The later gain is after the inflation adjustment. Tax is worked out on all the gains together, then shared by taxable amount.
      </Note>
      <div className="grid gap-3">
        <SubHeading>The rules, one at a time</SubHeading>
        {AUSTRALIAN_RULES.map((rule) => (
          <Fold key={rule.title} title={rule.title}>
            <p className="text-[14px] leading-6 text-ink">{rule.lead}</p>
            <BulletList items={rule.points} />
            <p className="border-l-2 border-[var(--pc-accent)] pl-3 text-[13px] leading-5 text-ink-2">
              <span className="font-bold text-ink">In this calculator: </span>
              {rule.here}
            </p>
            <Sources ids={rule.sourceIds} from={australianSources} />
          </Fold>
        ))}
      </div>
    </>
  );
}

function treatmentText(treatment: InvestmentTreatment, currency: string): string {
  const free = "annualExempt" in treatment && treatment.annualExempt !== "0" ? `, after the first ${localMoney({ amount: treatment.annualExempt, currency })}` : "";
  const share = "includedShare" in treatment && treatment.includedShare !== "1" ? ` on ${ratePercent(treatment.includedShare)} of it` : "";
  switch (treatment.kind) {
    case "exempt":
      return "Not taxed";
    case "ordinary":
      return `Income tax rates${share}${free}`;
    case "flat":
      return `${ratePercent(treatment.rate)} flat${share}${free}`;
    case "schedule": {
      const rates = treatment.brackets.map((bracket) => Number(bracket.rate));
      return `${ratePercent(String(Math.min(...rates)))} to ${ratePercent(String(Math.max(...rates)))}${free}`;
    }
    case "remittance":
      return "Income tax rates on the part brought in";
  }
}

const topRate = (rules: DestinationRules): string => {
  if (rules.incomeTax.layers.length === 0) return "None";
  // Layers can peak at different incomes; the highest band of each is where they meet.
  const total = rules.incomeTax.layers.reduce((sum, layer) => sum + Math.max(...layer.brackets.map((bracket) => Number(bracket.rate))) * Number(layer.multiplier), 0);
  return percent(total, 1);
};

/** Section 4. */
export function DestinationSection({ data, state, onChange }: { data: MainPayload; state: FormState; onChange: Change }) {
  const { destination: rules, destinationSources: sources, facts, sydney, result } = data;
  const money = (amount: string): string => localMoney({ amount, currency: rules.currency });
  const group = (entry: { sourceIds: string[]; confidence: "primary" | "secondary" | "unverified"; note?: string | undefined }) => (
    <div className="grid gap-2 border-t border-hairline pt-3">
      {entry.note ? <p className="text-[13px] leading-5 text-ink-3">{entry.note}</p> : null}
      <div className="flex flex-wrap items-center gap-3">
        <Confidence level={entry.confidence} />
        <Sources ids={entry.sourceIds} from={sources} />
      </div>
    </div>
  );
  const bands = (layers: DestinationRules["incomeTax"]["layers"]) =>
    layers.map((layer) => (
      <div key={layer.name} className="grid gap-2">
        <span className="text-[13px] font-bold text-ink">
          {layer.name}
          {layer.multiplier !== "1" ? <span className="font-normal text-ink-3"> (rates multiplied by {layer.multiplier})</span> : null}
        </span>
        <DataTable
          caption={layer.name}
          rows={layer.brackets}
          rowKey={(bracket) => bracket.over}
          columns={[
            { id: "over", name: "Taxable income over", value: (bracket) => bracket.over, cell: (bracket) => <span className="font-mono tabular-nums">{money(bracket.over)}</span> },
            { id: "rate", name: "Rate", numeric: true, value: (bracket) => bracket.rate, cell: (bracket) => ratePercent(bracket.rate) },
          ]}
        />
        {layer.allowance !== "0" || layer.credit !== "0" ? (
          <Note>
            {layer.allowance !== "0" ? `${money(layer.allowance)} comes off income first. ` : ""}
            {layer.credit !== "0" ? `${money(layer.credit)} comes off the tax.` : ""}
          </Note>
        ) : null}
      </div>
    ));
  return (
    <>
      <StatGrid>
        <Stat name="Top income tax rate" value={topRate(rules)} detail={`${rules.taxYear.label}, ${rules.referencePlace}`} />
        <Stat name="Your first year of tax there" value={dollars(result.destinationTax.total)} detail={result.destinationTax.socialContributions !== "0" ? `Including ${dollars(result.destinationTax.socialContributions)} of employee contributions` : "No employee contributions"} />
        <Stat name="Tax treaty with Australia" value={TREATY_COPY[rules.treatyWithAustralia.status]!} />
        <Stat name="One Australian dollar buys" value={`${rules.currency} ${Number(data.exchangeRate).toFixed(Number(data.exchangeRate) > 20 ? 2 : 4)}`} detail={`Fixed at ${data.exchangeDate}`} />
      </StatGrid>
      <div className="grid gap-3">
        <Fold title="Income tax" badge={topRate(rules)} defaultOpen>
          <p className="text-[14px] leading-6 text-ink">{rules.taxSystem.summary}</p>
          {rules.incomeTax.layers.length === 0 ? <p className="text-[14px] text-ink-2">There is no personal income tax.</p> : bands(rules.incomeTax.layers)}
          {rules.incomeTax.coupleLayers ? (
            <Fold title={rules.coupleFiling === "mandatory" ? "Married couples are taxed together" : "Joint rates for couples"}>{bands(rules.incomeTax.coupleLayers)}</Fold>
          ) : null}
          {rules.incomeTax.employmentDeduction ? (
            <Note>
              {ratePercent(rules.incomeTax.employmentDeduction.rate)} of pay comes off first, from {money(rules.incomeTax.employmentDeduction.minimum)} up to {money(rules.incomeTax.employmentDeduction.maximum)}.
            </Note>
          ) : null}
          {group(rules.incomeTax)}
        </Fold>
        <Fold title="Investments held outside the country" badge={treatmentText(rules.investment.foreignDividends, rules.currency)}>
          <dl className="grid gap-4 @lg:grid-cols-2">
            <Fact name="Dividends">{treatmentText(rules.investment.foreignDividends, rules.currency)}</Fact>
            <Fact name="Interest">{treatmentText(rules.investment.foreignInterest, rules.currency)}</Fact>
            <Fact name="Australian rent">{treatmentText(rules.investment.foreignRent, rules.currency)}</Fact>
            <Fact name="Gains on shares">{treatmentText(rules.investment.foreignShareGains, rules.currency)}</Fact>
          </dl>
          {rules.deemedReturn ? (
            <Note>
              Shares outside Australia that cost more than {money(rules.deemedReturn.costThreshold)} a person are taxed on an assumed return of {ratePercent(rules.deemedReturn.rate)} a year instead of their dividends.
            </Note>
          ) : null}
          {group(rules.investment)}
        </Fold>
        {rules.regimes.length > 0 ? (
          <Fold title="Tax concessions for newcomers" badge={`${rules.regimes.length}`}>
            {rules.regimes.map((regime) => (
              <div key={regime.id} className="grid gap-2 border-l border-hairline-strong pl-4">
                <span className="text-[14px] font-bold text-ink">
                  {regime.name}
                  <span className="font-normal text-ink-3">{regime.years ? `, up to ${regime.years} years` : ", no end date"}</span>
                </span>
                <p className="text-[13px] leading-5 text-ink-2">{regime.eligibility}</p>
                {!data.regimes.some((entry) => entry.id === regime.id) ? <p className="text-[13px] leading-5 text-ink-3">Not in the estimate: it is closed or can&apos;t be worked out from your entries.</p> : null}
                {group(regime)}
              </div>
            ))}
          </Fold>
        ) : null}
        <Fold title="Ways to live there" badge={`${rules.routes.length}`}>
          <DataTable
            caption={`Ways to live in ${rules.name}`}
            rows={data.routes}
            rowKey={(route) => route.id}
            selected={data.routeId}
            columns={[
              {
                id: "route",
                name: "Way in",
                value: (route) => route.name,
                cell: (route) => (
                  <span className="grid min-w-56 gap-1">
                    <button type="button" className={`text-left font-bold text-ink ${textLink}`} onClick={() => onChange({ route: route.id })}>
                      {route.name}
                    </button>
                    <span className="text-[12px] leading-4 text-ink-3">{route.summary}</span>
                  </span>
                ),
              },
              { id: "work", name: "Local work", value: (route) => route.localWork, cell: (route) => ({ yes: "Yes", no: "No", conditional: "With limits" })[route.localWork] },
              { id: "capital", name: "Capital", numeric: true, value: (route) => localMoney(route.minimumCapital), cell: (route) => localMoney(route.minimumCapital) },
              { id: "fees", name: "Government fees", numeric: true, value: (route) => localMoney(route.governmentFees), cell: (route) => (route.governmentFees ? localMoney(route.governmentFees) : "Not included") },
              { id: "income", name: "Minimum income", numeric: true, value: (route) => localMoney(route.minimumAnnualIncome), cell: (route) => (route.minimumAnnualIncome ? localMoney(route.minimumAnnualIncome) : "None stated") },
              { id: "sure", name: "Source", value: (route) => confidenceName(route.confidence), cell: (route) => <Confidence level={route.confidence} /> },
            ]}
          />
          {data.routes.filter((route) => route.note).map((route) => (
            <Note key={route.id}>
              {route.name}: {route.note}
            </Note>
          ))}
        </Fold>
        <Fold title="When you become a tax resident" badge={rules.taxResidence.dayCount ? `${rules.taxResidence.dayCount} days` : undefined}>
          <p className="text-[14px] leading-6 text-ink-2">{rules.taxResidence.summary}</p>
          {group(rules.taxResidence)}
        </Fold>
        <Fold title="Tax treaty with Australia" badge={TREATY_COPY[rules.treatyWithAustralia.status]}>
          <p className="text-[14px] leading-6 text-ink-2">{rules.treatyWithAustralia.summary}</p>
          {rules.treatyWithAustralia.status === "in_force" ? (
            <dl className="grid gap-4 @lg:grid-cols-2">
              <Fact name="Limit on tax on Australian dividends">{ratePercent(rules.treatyWithAustralia.dividendRate, "No limit, so 30%")}</Fact>
              <Fact name="Limit on tax on Australian interest">{ratePercent(rules.treatyWithAustralia.interestRate, "No limit, so 10%")}</Fact>
            </dl>
          ) : null}
          {group(rules.treatyWithAustralia)}
        </Fold>
        <Fold title="Staying for good" badge={rules.settlement.yearsToPermanentResidence === null ? "No set path" : `${rules.settlement.yearsToPermanentResidence} years to stay permanently`}>
          <p className="text-[14px] leading-6 text-ink-2">{rules.settlement.summary}</p>
          {group(rules.settlement)}
        </Fold>
        {result.destinationTax.wealthTax !== "0" || rules.wealthTax.brackets.length > 0 ? (
          <Fold title="Yearly wealth tax" badge={`${dollars(result.destinationTax.wealthTax)} in year 1`}>
            <p className="text-[14px] leading-6 text-ink-2">{rules.wealthTax.summary}</p>
            <Note>The estimate applies it to shares and cash, not to property in Australia.</Note>
            {group(rules.wealthTax)}
          </Fold>
        ) : null}
        <Fold title="Leaving again, and estates">
          <dl className="grid gap-4">
            <Fact name="Exit tax">{rules.exitTax.summary}</Fact>
            <Fact name="Estate and inheritance tax">{rules.estateTax.summary}</Fact>
          </dl>
          {group(rules.exitTax)}
          {group(rules.estateTax)}
        </Fold>
        <Fold title="Buying property as a foreigner">
          <p className="text-[14px] leading-6 text-ink-2">{rules.propertyForForeigners.summary}</p>
          {group(rules.propertyForForeigners)}
        </Fold>
        <Fold title="Rent and prices" badge={facts.rentRatio ? `Rent ${percent(Number(facts.rentRatio))} of Sydney` : "No rent figure"}>
          <dl className="grid gap-4 @lg:grid-cols-2">
            <Fact name="Family home, a year">{facts.familyRent ? `${dollars(facts.familyRent)}, against ${dollars(sydney.familyRent ?? "0")} in Sydney` : "No open figure found"}</Fact>
            <Fact name="Day-to-day prices">{facts.dailyCostRatio ? `${percent(Number(facts.dailyCostRatio))} of Sydney, measured in ${facts.dailyCostPlace}` : "No open figure found"}</Fact>
            {result.living.rentUsed ? <Fact name="Rent in your result">{dollars(result.living.rentUsed)} a year</Fact> : null}
          </dl>
        </Fold>
        {rules.watchOuts.length > 0 ? (
          <Fold title="Watch out for" badge={`${rules.watchOuts.length}`}>
            <BulletList items={rules.watchOuts} />
          </Fold>
        ) : null}
        {rules.pendingChanges.length > 0 ? (
          <Fold title="Changes on the way" badge={`${rules.pendingChanges.length}`}>
            {rules.pendingChanges.map((change) => (
              <div key={change.change} className="grid gap-1 border-l border-hairline-strong pl-3">
                <span className="text-[13px] leading-5 text-ink-2">{change.change}</span>
                <span className="font-mono text-[11px] text-ink-3">
                  {change.effective}, {change.status}
                </span>
                <Sources ids={change.sourceIds} from={sources} />
              </div>
            ))}
          </Fold>
        ) : null}
        <Fold title="Left out of this estimate" badge={`${rules.notModelled.length}`}>
          <BulletList items={rules.notModelled} />
        </Fold>
      </div>
      {state.regime === "" && data.regimes.length > 0 ? <Note>Ordinary tax rules are in use. Pick a concession beside your destination to see its effect.</Note> : null}
    </>
  );
}

/** Section 7. */
export function SchoolsSection({ data, rows }: { data: MainPayload; rows: CompareRow[] }) {
  const { education, name } = data.destination;
  const sources = data.destinationSources;
  const scored = rows.filter((row) => row.schoolScore !== null).sort((a, b) => b.schoolScore! - a.schoolScore!);
  const sydney = data.sydney.pisa;
  const average = sydney ? (sydney.mathematics + sydney.reading + sydney.science) / 3 : 0;
  return (
    <>
      <StatGrid>
        <Stat
          name={`PISA 2025: ${name}`}
          value={data.facts.pisa ? String(Math.round((data.facts.pisa.mathematics + data.facts.pisa.reading + data.facts.pisa.science) / 3)) : "Did not take part"}
          detail={data.facts.pisa ? `Maths ${data.facts.pisa.mathematics}, reading ${data.facts.pisa.reading}, science ${data.facts.pisa.science}` : "No comparable test result"}
        />
        <Stat name="PISA 2025: Australia" value={String(Math.round(average))} detail={sydney ? `Maths ${sydney.mathematics}, reading ${sydney.reading}, science ${sydney.science}` : ""} />
        <Stat
          name="Published school fee"
          value={education.schoolFee ? `${education.schoolFee.currency} ${Number(education.schoolFee.low).toLocaleString("en-AU")} to ${Number(education.schoolFee.high).toLocaleString("en-AU")}` : "None found"}
          detail={education.schoolFee ? `${education.schoolFee.school}, ${education.schoolFee.schoolYear}` : "Your Australian fee is used instead"}
        />
        <Stat name="Fee in your result" value={dollars(data.result.living.schoolFeeUsed)} detail="A year for each child" />
      </StatGrid>
      <Note>
        PISA tests 15-year-olds in all kinds of schools. It says little about international schools, which many families who move use. The fee is from one school and is only a guide.
      </Note>
      {education.universities.length > 0 ? (
        <div className="grid gap-3">
          <SubHeading>Highest-placed universities</SubHeading>
          <DataTable
            caption={`Universities in ${name}`}
            rows={education.universities}
            rowKey={(entry) => entry.name}
            columns={[
              { id: "name", name: "University", value: (entry) => entry.name, cell: (entry) => entry.name },
              { id: "rank", name: "World rank", numeric: true, value: (entry) => entry.rank, cell: (entry) => entry.rank },
              { id: "ranking", name: "Ranking", value: (entry) => entry.ranking, cell: (entry) => entry.ranking },
            ]}
          />
        </div>
      ) : null}
      <Sources ids={education.sourceIds} from={sources} />
      <DataTable
        caption="PISA 2025 results by destination"
        rows={scored}
        rowKey={(row) => row.code}
        selected={data.destination.code}
        sortable
        initialSort={{ id: "average", descending: true }}
        csvName="leaving-australia-schools.csv"
        columns={[
          { id: "name", name: "Destination", value: (row) => row.name, cell: (row) => row.name },
          { id: "average", name: "Average", numeric: true, value: (row) => Math.round(row.schoolScore!), cell: (row) => Math.round(row.schoolScore!) },
          { id: "gap", name: "Against Australia", numeric: true, value: (row) => Math.round(row.schoolScore! - average), cell: (row) => { const gap = Math.round(row.schoolScore! - average); return gap > 0 ? `+${gap}` : gap < 0 ? `−${-gap}` : "0"; } },
          { id: "maths", name: "Maths", numeric: true, value: (row) => row.facts.pisa!.mathematics, cell: (row) => row.facts.pisa!.mathematics },
          { id: "reading", name: "Reading", numeric: true, value: (row) => row.facts.pisa!.reading, cell: (row) => row.facts.pisa!.reading },
          { id: "science", name: "Science", numeric: true, value: (row) => row.facts.pisa!.science, cell: (row) => row.facts.pisa!.science },
        ]}
      />
      <Note>No result: {rows.filter((row) => row.schoolScore === null).map((row) => row.name).join(", ")}.</Note>
    </>
  );
}

/** Section 8. */
export function LawSection({ data }: { data: MainPayload }) {
  return (
    <>
      <DataTable
        caption="Australian law changes that affect people leaving"
        rows={LAW_CHANGES}
        rowKey={(row) => row.measure}
        columns={[
          { id: "measure", name: "Change", value: (row) => row.measure, cell: (row) => <span className="block min-w-44 font-bold">{row.measure}</span> },
          { id: "status", name: "Status", value: (row) => row.status, cell: (row) => <span className="whitespace-nowrap">{row.status}</span> },
          { id: "effect", name: "What it does", value: (row) => row.effect, cell: (row) => <span className="block min-w-56">{row.effect}</span> },
          { id: "here", name: "In this calculator", value: (row) => row.here, cell: (row) => <span className="grid min-w-56 gap-1">{row.here}<Sources ids={row.sourceIds.slice(0, 1)} from={data.australianSources} /></span> },
        ]}
      />
      <SubHeading>Changes on the way in {data.destination.name}</SubHeading>
      {data.destination.pendingChanges.length === 0 ? (
        <p className="text-[14px] text-ink-2">None found when the rules were read.</p>
      ) : (
        <BulletList items={data.destination.pendingChanges.map((change) => `${change.change} (${change.effective}, ${change.status})`)} />
      )}
    </>
  );
}

/** Section 9. */
export function MethodSection({ data }: { data: MainPayload }) {
  const once = (sources: SourceRecordV1[]) => sources.filter((source, index) => sources.findIndex((entry) => entry.url === source.url) === index);
  const groups: Array<[string, SourceRecordV1[]]> = [
    ["Australian rules", once(data.australianSources)],
    [`Rules in ${data.destination.name}`, once(data.destinationSources)],
    ["Exchange rates, prices, schools and citizenship", once(data.crossCountrySources)],
  ];
  return (
    <>
      <div className="grid gap-3">
        {ASSUMPTIONS.map((group) => (
          <Fold key={group.title} title={group.title}>
            <BulletList items={group.points} />
          </Fold>
        ))}
        <Fold title="Not covered">
          <BulletList items={NOT_COVERED} />
        </Fold>
      </div>
      <div className="grid gap-3">
        <SubHeading>Purpose and limits</SubHeading>
        <BulletList
          items={[
            "This calculator estimates how moving overseas could change a household's tax, costs and wealth. It is general information for exploring, and not a basis for deciding on any financial product.",
            "It can't know whether you've stopped being a tax resident, or whether you qualify for a visa, treaty or concession.",
            "Real results will differ. Laws are still changing, and small changes in growth rates move the answer a lot.",
            "Speak to a registered tax agent in Australia and an adviser in the other country before you act.",
            "Your entries stay in this browser. Share links hold your entries, so send them only to people you trust.",
          ]}
        />
      </div>
      <div className="grid gap-3">
        <SubHeading>Sources</SubHeading>
        {groups.map(([title, sources]) => (
          <Fold key={title} title={title} badge={`${sources.length}`}>
            <ul className="grid gap-2">
              {sources.map((source) => (
                <li key={source.url} className="text-[13px] leading-5 text-ink-2">
                  <a href={source.url} target="_blank" rel="noopener noreferrer" className={`break-words ${textLink}`}>
                    {source.authority}, {source.title}
                  </a>
                  <span className="text-ink-3">. Read {source.retrievedAt.slice(0, 10)}</span>
                </li>
              ))}
            </ul>
          </Fold>
        ))}
      </div>
    </>
  );
}

/** Section 11. */
export function ResidencySection({
  data,
  rows,
  mix,
  onMix,
  onChange,
}: {
  data: MainPayload;
  rows: MixRow[] | null;
  mix: MixForm;
  onMix: (change: Partial<MixForm>) => void;
  onChange: Change;
}) {
  const [view, setView] = useState<"residency" | "passport">("residency");
  const selected = rows?.find((row) => row.code === data.destination.code);
  const gains = 100 - (Number(mix.work) || 0) - (Number(mix.dividends) || 0) - (Number(mix.interest) || 0);
  const shown = useMemo(
    () =>
      (rows ?? [])
        .filter((row) => view === "residency" || row.passport !== null)
        .map((row) => ({ ...row, score: view === "residency" ? row.ease : row.passport! }))
        .sort((a, b) => Number(b.saved) - Number(a.saved)),
    [rows, view],
  );
  const { settlement } = data.destination;
  const citizenship = data.citizenship;
  return (
    <>
      <Note>
        This looks at tax rates and entry rules only, for one person with the income below. It uses each country&apos;s real tax schedule at that income. Exit tax, prices and your assets are in the sections above.
      </Note>
      <div className="grid gap-4 @xl:grid-cols-2 @4xl:grid-cols-4">
        <NumberField id="la-mix-income" label="Yearly income" unit="AUD" value={mix.income} onChange={(income) => onMix({ income })} />
        <NumberField id="la-mix-work" label="From work" unit="%" value={mix.work} onChange={(work) => onMix({ work })} />
        <NumberField id="la-mix-dividends" label="From dividends" unit="%" value={mix.dividends} onChange={(dividends) => onMix({ dividends })} />
        <NumberField
          id="la-mix-interest"
          label="From interest"
          unit="%"
          value={mix.interest}
          onChange={(interest) => onMix({ interest })}
          error={gains < 0 ? "Shares add up to more than 100%." : undefined}
        />
      </div>
      <div className="grid gap-4 @xl:grid-cols-2">
        <p className="text-[13px] leading-5 text-ink-2">The rest, {Math.max(0, gains)}%, is gains on shares held for over a year. Dividends are treated as foreign, with no franking.</p>
        <ToggleField
          id="la-mix-regimes"
          label="Use newcomer concessions"
          description="Averages the lowest-tax concession over 10 years, for as long as it lasts"
          checked={mix.useRegimes}
          onChange={(useRegimes) => onMix({ useRegimes })}
        />
      </div>
      {selected ? (
        <StatGrid>
          <Stat name={`Tax in ${data.destination.name}`} value={percent(selected.awayRate, 1)} detail={`${percent(selected.homeRate, 1)} in Australia`} />
          <Stat name="Yearly tax difference" value={signedDollars(selected.saved)} detail="Less tax when above zero" />
          <Stat name="Getting in" value={`${selected.ease} of 100`} detail={selected.routeName} />
          <Stat name="Citizenship" value={selected.passport === null ? "No set path" : `${selected.passport} of 100`} detail={selected.passport === null ? "" : `${selected.passportYears} years`} />
        </StatGrid>
      ) : null}
      <div className="grid gap-4 @3xl:grid-cols-2">
        <Fold title={`Settling in ${data.destination.name}`} defaultOpen>
          <dl className="grid gap-4">
            <Fact name="Years to permanent residence">{settlement.yearsToPermanentResidence === null ? "No set path" : settlement.yearsToPermanentResidence}</Fact>
            <Fact name="Years to citizenship">{selected?.passportYears ?? "No set path"}</Fact>
            <Fact name="Other citizenships">{DUAL_COPY[settlement.dualCitizenship]}</Fact>
            <Fact name="Language or civics test">{settlement.languageOrCivicsTest === null ? "Not confirmed" : settlement.languageOrCivicsTest ? "Yes" : "No"}</Fact>
            <Fact name="Military service">{settlement.militaryService === null ? "Not confirmed" : settlement.militaryService ? "Can apply" : "No"}</Fact>
            <Fact name="Days a year to keep your status">{settlement.daysPerYearToKeepStatus ?? "None stated"}</Fact>
          </dl>
          <Confidence level={settlement.confidence} />
        </Fold>
        {citizenship ? (
          <Fold title={`Your citizenship: ${citizenship.name}`} defaultOpen>
            <dl className="grid gap-4">
              <Fact name="If you take a second citizenship">
                {{ kept: "You keep this one", lost: "You usually lose this one", permission: "You need permission first", unknown: "Not confirmed" }[citizenship.secondCitizenship]}
              </Fact>
              <Fact name="Places here you can live without a visa">
                {data.destinations.filter((entry) => citizenship.rightToLive.includes(entry.code.slice(0, 2))).map((entry) => entry.name).join(", ") || "None of the 32"}
              </Fact>
            </dl>
            <p className="text-[13px] leading-5 text-ink-3">{citizenship.note}</p>
            <Confidence level={citizenship.confidence} />
          </Fold>
        ) : null}
      </div>
      <div className="grid gap-4">
        <div role="group" aria-label="Table" className="flex flex-wrap gap-2">
          {(["residency", "passport"] as const).map((entry) => (
            <button
              key={entry}
              type="button"
              aria-pressed={view === entry}
              onClick={() => setView(entry)}
              className={`nexus-quiet-button min-h-11 px-4 font-mono text-[10px] uppercase tracking-[0.14em] focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-focus ${view === entry ? "bg-ink! text-canvas!" : "text-ink-2 hover:text-ink"}`}
            >
              {entry === "residency" ? "Living there" : "Citizenship"}
            </button>
          ))}
        </div>
        {rows ? (
          <DataTable
            key={view}
            caption={view === "residency" ? "Tax and residency by destination" : "Tax and citizenship by destination"}
            rows={shown}
            rowKey={(row) => row.code}
            selected={data.destination.code}
            sortable
            csvName={`leaving-australia-${view}.csv`}
            columns={[
              {
                id: "name",
                name: "Destination",
                value: (row) => row.name,
                cell: (row) => (
                  <button type="button" className={`text-left ${textLink}`} onClick={() => onChange({ destination: row.code, route: "", regime: "" })}>
                    {row.name}
                  </button>
                ),
              },
              { id: "saved", name: "Tax difference", numeric: true, value: (row) => Number(row.saved), cell: (row) => <Signed value={row.saved} /> },
              { id: "rate", name: "Tax rate there", numeric: true, value: (row) => row.awayRate, cell: (row) => percent(row.awayRate, 1) },
              { id: "score", name: view === "residency" ? "Getting in" : "Citizenship score", numeric: true, value: (row) => row.score, cell: (row) => row.score },
              view === "residency"
                ? { id: "years", name: "Years to stay for good", numeric: true, value: (row) => row.yearsToPermanentResidence ?? 999, cell: (row) => (row.yearsToPermanentResidence === null ? "No set path" : row.yearsToPermanentResidence === 0 ? "Right now" : row.yearsToPermanentResidence) }
                : { id: "years", name: "Years", numeric: true, value: (row) => row.passportYears, cell: (row) => row.passportYears },
              view === "residency"
                ? { id: "capital", name: "Capital", numeric: true, value: (row) => Number(row.capital), cell: (row) => (row.capital === "0" ? "None" : shortDollars(row.capital)) }
                : { id: "dual", name: "Other citizenships", value: (row) => DUAL_COPY[row.dual] ?? "", cell: (row) => <span className="block min-w-40">{DUAL_COPY[row.dual]}</span> },
              { id: "note", name: "Based on", value: (row) => row.regime ?? row.routeName, cell: (row) => <span className="block min-w-44">{row.regime ? `${row.routeName}, ${row.regime}` : row.routeName}</span> },
            ]}
          />
        ) : null}
        {view === "passport" && rows ? <Note>No set path to citizenship: {rows.filter((row) => row.passport === null).map((row) => row.name).join(", ")}.</Note> : null}
      </div>
      <Fold title="How the scores work">
        <BulletList
          items={[
            `Getting in starts at 100. A place where you can already live by right keeps 100.`,
            `The kind of route takes off ${EASE_POINTS.basis.investment} for investment, ${EASE_POINTS.basis.income} for proof of income, ${EASE_POINTS.basis.job} for a job offer or a points test, and ${EASE_POINTS.basis.discretion} where officials decide.`,
            `Capital above $${EASE_POINTS.capitalFrom.toLocaleString("en-AU")} takes off ${EASE_POINTS.capitalPerTenfold} for every tenfold increase, up to ${EASE_POINTS.capitalCap}.`,
            `Each year to permanent residence takes off ${EASE_POINTS.perYearToPermanentResidence}, up to ${EASE_POINTS.permanentResidenceCap}. No set path takes off ${EASE_POINTS.noPermanentResidence}.`,
            `Citizenship starts at 100 and loses ${PASSPORT_POINTS.perYear} a year of waiting, up to ${PASSPORT_POINTS.yearsCap}, plus ${PASSPORT_POINTS.languageOrCivicsTest} for a test, ${PASSPORT_POINTS.militaryService} for military service, and ${PASSPORT_POINTS.renounce} if you have to give up other citizenships.`,
            "The weights are PaymentCalcs' own judgement. No official body publishes scores like these.",
          ]}
        />
      </Fold>
      <Note>Visa and citizenship rules here are for other countries. This is general information, not immigration advice.</Note>
    </>
  );
}

export type MixForm = { income: string; work: string; dividends: string; interest: string; useRegimes: boolean };

/** null while an entry can't be read as a number. */
export function parseMix(form: MixForm, remitted: string): IncomeMix | null {
  const income = form.income.replace(/[$,\s]/g, "");
  const shares = [form.work, form.dividends, form.interest].map((entry) => entry.trim());
  if (!/^\d{1,10}$/.test(income) || shares.some((entry) => !/^\d{1,3}$/.test(entry))) return null;
  if (shares.reduce((sum, entry) => sum + Number(entry), 0) > 100) return null;
  const share = (entry: string): string => String(Number(entry) / 100);
  const remittedNumber = Number(remitted);
  return {
    income,
    work: share(shares[0]!),
    dividends: share(shares[1]!),
    interest: share(shares[2]!),
    years: 10,
    useRegimes: form.useRegimes,
    remittedShare: Number.isFinite(remittedNumber) ? String(Math.min(1, Math.max(0, remittedNumber / 100))) : "0.25",
  };
}

/** Section 12. */
export function EvidenceSection({ data }: { data: MainPayload }) {
  const rules = data.destination;
  const [filter, setFilter] = useState("");
  const entries: Array<{ topic: string; finding: string; confidence: "primary" | "secondary" | "unverified"; note: string; sourceIds: string[] }> = [
    ["Tax system", rules.taxSystem.summary, rules.taxSystem] as const,
    ["Income tax", `Top rate ${topRate(rules)}, ${rules.taxYear.label}`, rules.incomeTax] as const,
    ["Employee contributions", rules.socialContributions.items.map((item) => `${item.name} ${ratePercent(item.rate)}`).join("; ") || "None", rules.socialContributions] as const,
    ["Dividends from abroad", treatmentText(rules.investment.foreignDividends, rules.currency), rules.investment] as const,
    ["Gains on foreign shares", treatmentText(rules.investment.foreignShareGains, rules.currency), rules.investment] as const,
    ["Wealth tax", rules.wealthTax.summary, rules.wealthTax] as const,
    ...rules.regimes.map((regime) => [`Concession: ${regime.name}`, regime.eligibility, regime] as const),
    ["Tax residence", rules.taxResidence.summary, rules.taxResidence] as const,
    ["Treaty with Australia", rules.treatyWithAustralia.summary, rules.treatyWithAustralia] as const,
    ...rules.routes.map((route) => [`Way in: ${route.name}`, route.summary, route] as const),
    ["Permanent residence and citizenship", rules.settlement.summary, rules.settlement] as const,
    ["Exit tax", rules.exitTax.summary, rules.exitTax] as const,
    ["Estate tax", rules.estateTax.summary, rules.estateTax] as const,
    ["Foreign property buyers", rules.propertyForForeigners.summary, rules.propertyForForeigners] as const,
    ["Schools and universities", rules.education.schoolFee ? `${rules.education.schoolFee.school}, ${rules.education.schoolFee.schoolYear}` : "No published fee found", rules.education] as const,
  ].map(([topic, finding, entry]) => ({ topic, finding, confidence: entry.confidence, note: entry.note ?? "", sourceIds: entry.sourceIds }));
  const needle = filter.trim().toLowerCase();
  const shown = needle ? entries.filter((entry) => `${entry.topic} ${entry.finding} ${entry.note} ${confidenceName(entry.confidence)}`.toLowerCase().includes(needle)) : entries;
  const count = (level: "primary" | "secondary" | "unverified") => entries.filter((entry) => entry.confidence === level).length;
  return (
    <>
      <StatGrid>
        <Stat name="From official sources" value={String(count("primary"))} detail="Read on a government, tax office or legislation page" />
        <Stat name="From professional summaries" value={String(count("secondary"))} detail="Read in a firm's published guide" />
        <Stat name="Not confirmed" value={String(count("unverified"))} detail="No page confirming it could be opened" />
        <Stat name="Last read" value={data.retrievedAt} detail={`${data.destinationSources.length} sources for ${rules.name}`} />
      </StatGrid>
      <label className="grid max-w-md gap-1.5 font-mono text-[11px] uppercase tracking-[0.14em] text-ink-2">
        Find a topic
        <input
          type="search"
          value={filter}
          onChange={(event) => setFilter(event.target.value)}
          className="nexus-input min-h-11 bg-surface px-3 font-sans text-[15px] normal-case tracking-normal text-ink outline-none focus:border-focus"
        />
      </label>
      <DataTable
        caption={`Evidence for ${rules.name}`}
        rows={shown}
        rowKey={(entry) => entry.topic}
        csvName={`leaving-australia-evidence-${rules.code}.csv`}
        columns={[
          { id: "topic", name: "Topic", value: (entry) => entry.topic, cell: (entry) => <span className="font-bold">{entry.topic}</span> },
          { id: "finding", name: "What was found", value: (entry) => entry.finding, cell: (entry) => (<span className="grid min-w-72 gap-1">{entry.finding}{entry.note ? <span className="text-[12px] leading-4 text-ink-3">{entry.note}</span> : null}</span>) },
          { id: "sure", name: "How sure", value: (entry) => confidenceName(entry.confidence), cell: (entry) => <Confidence level={entry.confidence} /> },
          { id: "sources", name: "Sources", value: (entry) => entry.sourceIds.flatMap((id) => data.destinationSources.filter((source) => source.sourceId === id).map((source) => source.url)).join(" "), cell: (entry) => <span className="block min-w-56"><Sources ids={entry.sourceIds} from={data.destinationSources} /></span> },
        ]}
      />
      {shown.length === 0 ? <p role="status" className="text-[14px] text-ink-2">Nothing matches that.</p> : null}
    </>
  );
}
