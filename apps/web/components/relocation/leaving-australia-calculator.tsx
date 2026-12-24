"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  CalculatorHeader,
  CalculatorShell,
  DraftRulesBanner,
  EmptyState,
  EngineFailureState,
  RuleUnavailableState,
  ScenarioActions,
  UniversalDisclosure,
} from "@paymentcalcs/calculation-ui";
import { getRegistryEntry } from "@paymentcalcs/calculator-registry";
import type { ProfileId, StrategyId } from "@paymentcalcs/engine-relocation";
import { WEIGHT_PRESET_NAMES } from "../../lib/relocation/copy";
import { isNegative, monthLabel, shortDollars } from "../../lib/relocation/format";
import {
  DEFAULT_DEPARTURE,
  PLAN_KEYS,
  changesFromProfile,
  currentStrategy,
  parseState,
  profileState,
  stateFromChanges,
  withStrategy,
  type FieldKey,
  type FormState,
} from "../../lib/relocation/state";
import { downloadText, scenarioText } from "../../lib/relocation/export-text";
import { RelocationClient, RelocationClientContext, useRelocationJob } from "../../lib/relocation/use-job";
import { useScenarioActions } from "../pay/use-scenario-actions";
import { AnswerDetail, AnswerSummary } from "./answer";
import { InputsPanel } from "./inputs-panel";
import { Loading, Section, quietButton, textLink } from "./parts";
import {
  AustralianExitSection,
  DestinationSection,
  EvidenceSection,
  LawSection,
  MethodSection,
  ResidencySection,
  SchoolsSection,
  parseMix,
  type MixForm,
} from "./sections-facts";
import { CompareSection, LeadersSection, RankingSection, ScenarioSection } from "./sections-money";

const entry = getRegistryEntry("AU-PAY-017")!;

const SECTIONS = [
  { id: "answer", number: "2", title: "How the answer is made up", nav: "Answer" },
  { id: "scenarios", number: "2A", title: "What changes the answer", nav: "What if" },
  { id: "australia", number: "3", title: "Leaving Australian tax", nav: "Leaving" },
  { id: "destination", number: "4", title: "Where you're going", nav: "Destination" },
  { id: "ranking", number: "5", title: "Rank places your way", nav: "Rank" },
  { id: "compare", number: "6", title: "Compare all 32 places", nav: "Compare" },
  { id: "schools", number: "7", title: "Schools and universities", nav: "Schools" },
  { id: "law", number: "8", title: "Law changes", nav: "Law" },
  { id: "method", number: "9", title: "Method, assumptions and sources", nav: "Method" },
  { id: "leaders", number: "10", title: "Highest results by household and plan", nav: "Highest" },
  { id: "residency", number: "11", title: "Residency and citizenship", nav: "Residency" },
  { id: "evidence", number: "12", title: "Evidence register", nav: "Evidence" },
] as const;
type SectionId = (typeof SECTIONS)[number]["id"];

const MONEY_KEYS: FieldKey[] = [
  "income1", "income2", "incomeAbroad1", "incomeAbroad2", "auValue", "auCost", "intlValue", "intlCost", "australianFunds", "cash",
  "homeValue", "homeCost", "propertyValue", "propertyCost", "companyValue", "companyCost", "companyDividends", "trustAssets",
  "trustGains", "trustDistributions", "relocation", "spending", "rentInAustralia", "schoolFeeAustralia", "universityAustralia", "universityAbroad",
];
const OPTIONAL_KEYS: FieldKey[] = ["au2027", "intl2027", "home2027", "property2027", "company2027", "rentAbroad", "schoolFeeAbroad"];

/** Entries that describe the household; the destination, dates and plan stay. */
const KEEP_ON_PROFILE: Array<keyof FormState> = ["destination", "route", "regime", "departure", "yearsAway", "citizenship", "compareConcessions", ...PLAN_KEYS];

export function LeavingAustraliaCalculator() {
  const [client, setClient] = useState<RelocationClient | null>(null);
  useEffect(() => {
    const created = new RelocationClient();
    setClient(created);
    return () => created.stop();
  }, []);
  return (
    <RelocationClientContext.Provider value={client}>
      <Calculator />
    </RelocationClientContext.Provider>
  );
}

function Calculator() {
  const [state, setState] = useState<FormState>(() => profileState("investor"));
  const [asOf, setAsOf] = useState<string | null>(null);
  const [open, setOpen] = useState<ReadonlySet<SectionId>>(() => new Set<SectionId>(["answer"]));
  const [mix, setMix] = useState<MixForm>({ income: "500,000", work: "40", dividends: "20", interest: "20", useRegimes: false });
  const [printing, setPrinting] = useState(false);
  const change = useCallback((next: Partial<FormState>) => setState((previous) => ({ ...previous, ...next })), []);

  const packIds = useRef<string[]>([]);
  const scenario = useScenarioActions<Record<string, string | boolean>>({
    calculatorId: entry.id,
    state: changesFromProfile(state),
    onHydrate: (saved) => setState(stateFromChanges(saved)),
    rulePackIds: packIds.current,
  });

  // The clock is read once, after mount, so server and browser markup agree.
  useEffect(() => {
    const now = new Date();
    const month = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
    setAsOf(month);
    setState((previous) => {
      if (previous.departure >= month) return previous;
      const next = month > DEFAULT_DEPARTURE ? `${now.getFullYear() + 1}-${month.slice(5)}` : DEFAULT_DEPARTURE;
      return { ...previous, departure: next };
    });
  }, []);

  const parsed = useMemo(() => (asOf ? parseState(state, asOf, state.route || "auto") : null), [state, asOf]);
  const valid = parsed?.ok === true;
  const errors = parsed && !parsed.ok ? parsed.errors : {};
  const isOpen = (id: SectionId) => open.has(id);
  const parsedMix = useMemo(() => parseMix(mix, state.remittedShare), [mix, state.remittedShare]);

  const main = useRelocationJob("main", state, asOf, { enabled: valid });
  const compare = useRelocationJob("compare", state, asOf, { enabled: valid && (isOpen("ranking") || isOpen("compare") || isOpen("schools")), delay: 400 });
  const scenarios = useRelocationJob("scenarios", state, asOf, { enabled: valid && isOpen("scenarios"), delay: 400 });
  const leaders = useRelocationJob("leaders", state, asOf, { enabled: valid && isOpen("leaders"), delay: 400 });
  const mixJob = useRelocationJob("mix", state, asOf, {
    enabled: valid && isOpen("residency") && parsedMix !== null,
    ...(parsedMix ? { mix: parsedMix } : {}),
    delay: 400,
  });

  const data = main.result;
  if (data) packIds.current = data.rulePackIds;
  const strategy = currentStrategy(state);
  const pickStrategy = useCallback((id: StrategyId) => setState((previous) => withStrategy(previous, id)), []);

  const chooseProfile = (profile: ProfileId) =>
    setState((previous) => {
      const next = profileState(profile) as unknown as Record<string, string | boolean>;
      for (const key of KEEP_ON_PROFILE) next[key] = previous[key];
      return next as unknown as FormState;
    });
  const clearAmounts = () =>
    change(Object.fromEntries([...MONEY_KEYS.map((key) => [key, "0"]), ...OPTIONAL_KEYS.map((key) => [key, ""])]) as Partial<FormState>);

  const toggle = (id: SectionId) =>
    setOpen((previous) => {
      const next = new Set(previous);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  const goTo = (id: SectionId) => {
    setOpen((previous) => new Set(previous).add(id));
    requestAnimationFrame(() => document.getElementById(id)?.scrollIntoView({ block: "start" }));
  };

  useEffect(() => {
    const before = () => setPrinting(true);
    const after = () => setPrinting(false);
    window.addEventListener("beforeprint", before);
    window.addEventListener("afterprint", after);
    return () => {
      window.removeEventListener("beforeprint", before);
      window.removeEventListener("afterprint", after);
    };
  }, []);

  const failure = main.failure;
  const rulesMissing = failure?.reason === "rules";
  const place = data?.destination.name ?? "your destination";

  const summaries: Record<SectionId, string> = {
    answer: "Each part of the result, the four leaving plans and every year",
    scenarios: "Pay, property and share growth, and each plan in every place",
    australia: data ? `${shortDollars(data.result.exitTax)} of tax on leaving, and the rules behind it` : "Tax on leaving, and the rules behind it",
    destination: `Tax, visas, treaty, rent and rules in ${place}`,
    ranking: `Your own weights for six things. Starts from ${WEIGHT_PRESET_NAMES.balanced}.`,
    compare: "Your household in every destination, plus rent and prices",
    schools: "Test results, one published fee and leading universities",
    law: "What has changed, what starts later and what is still unsettled",
    method: "What is compared, the defaults and why, and every source",
    leaders: "Three sample households, four plans, on money alone",
    residency: "Tax rates against how hard it is to stay or become a citizen",
    evidence: `How sure each fact about ${place} is`,
  };

  const renderSection = (id: SectionId) => {
    if (!data) return <Loading what="this section" />;
    switch (id) {
      case "answer":
        return <AnswerDetail data={data} strategy={strategy} onStrategy={pickStrategy} />;
      case "scenarios":
        return scenarios.result ? <ScenarioSection data={data} payload={scenarios.result} state={state} onChange={change} onStrategy={pickStrategy} /> : <Loading what="every scenario" />;
      case "australia":
        return <AustralianExitSection data={data} />;
      case "destination":
        return <DestinationSection data={data} state={state} onChange={change} />;
      case "ranking":
        return compare.result ? <RankingSection rows={compare.result} state={state} onChange={change} /> : <Loading what="every destination" />;
      case "compare":
        return compare.result ? <CompareSection rows={compare.result} state={state} onChange={change} data={data} /> : <Loading what="every destination" />;
      case "schools":
        return compare.result ? <SchoolsSection data={data} rows={compare.result} /> : <Loading what="school results" />;
      case "law":
        return <LawSection data={data} />;
      case "method":
        return <MethodSection data={data} />;
      case "leaders":
        return leaders.result ? (
          <LeadersSection
            payload={leaders.result}
            onUse={(code, profile, id_) =>
              setState((previous) => withStrategy({ ...profileState(profile), departure: previous.departure, citizenship: previous.citizenship, destination: code }, id_))
            }
          />
        ) : (
          <Loading what="every household and plan" />
        );
      case "residency":
        return <ResidencySection data={data} rows={mixJob.result} mix={mix} onMix={(next) => setMix((previous) => ({ ...previous, ...next }))} onChange={change} />;
      case "evidence":
        return <EvidenceSection data={data} />;
    }
  };

  return (
    <>
      {data?.draft ? <DraftRulesBanner /> : null}
      <CalculatorShell
        header={
          <CalculatorHeader
            meta={{
              title: entry.displayName,
              lede: entry.seo.description,
              jurisdictionLabel: "Australia and 32 destinations",
              periodLabel: asOf ? `As of ${monthLabel(asOf)}` : "Today's rules",
              calculationClass: entry.calculationClass,
              ruleStatus: rulesMissing
                ? { label: "Rules unavailable", tone: "warn" }
                : !data
                  ? { label: "Loading rules", tone: "neutral" }
                  : data.draft
                    ? { label: "Draft rules, not verified", tone: "draft" }
                    : { label: "Current", tone: "neutral" },
            }}
            methodologyHref={`/methodology/${entry.slug}`}
            actions={
              <ScenarioActions
                onSave={scenario.onSave}
                onShare={scenario.onShare}
                onReset={() => setState({ ...profileState(state.profile), departure: state.departure >= (asOf ?? "") ? state.departure : DEFAULT_DEPARTURE })}
              />
            }
          />
        }
        inputs={
          rulesMissing ? (
            <RuleUnavailableState jurisdictionLabel="leaving Australia" detail={failure.error} />
          ) : (
            <InputsPanel state={state} onChange={change} errors={errors} data={data} onProfile={chooseProfile} onClear={clearAmounts} />
          )
        }
        results={
          rulesMissing ? (
            <EmptyState>No result can be shown while the required rules are unavailable.</EmptyState>
          ) : parsed && !parsed.ok ? (
            <div role="status">
              <EmptyState>Some entries need attention. Fix the marked fields to see a result: {Object.values(errors)[0]}</EmptyState>
            </div>
          ) : failure ? (
            <EngineFailureState referenceId="PC-E25" />
          ) : !data ? (
            <Loading what="your result" />
          ) : (
            <div className="grid gap-6">
              <AnswerSummary data={data} years={state.yearsAway} strategy={strategy} stale={main.running} />
              <div className="no-print flex flex-wrap gap-2">
                <button type="button" className={quietButton} onClick={() => goTo("compare")}>
                  Compare all places
                </button>
                <button type="button" className={quietButton} onClick={() => downloadText(`leaving-australia-${data.destination.code}.txt`, scenarioText(data, state, strategy))}>
                  Export for an AI assistant
                </button>
              </div>
            </div>
          )
        }
        explanation={
          rulesMissing || !valid ? null : (
            <div className="grid min-w-0 gap-4">
              <nav aria-label="Sections" className="no-print sticky top-0 z-30 -mx-4 overflow-x-auto border-y border-hairline bg-canvas px-4 md:mx-0">
                <ul className="flex w-max items-center gap-1 py-1">
                  {SECTIONS.map((section) => (
                    <li key={section.id}>
                      <button
                        type="button"
                        onClick={() => goTo(section.id)}
                        className="inline-flex min-h-11 items-center px-3 text-[13px] text-ink-2 hover:text-ink focus-visible:outline-3 focus-visible:outline-offset-[-3px] focus-visible:outline-focus"
                      >
                        {section.nav}
                      </button>
                    </li>
                  ))}
                </ul>
              </nav>
              <div className="no-print flex flex-wrap gap-2">
                <button type="button" className={quietButton} onClick={() => setOpen(new Set(["answer"]))}>
                  Answer only
                </button>
                <button type="button" className={quietButton} onClick={() => setOpen(new Set(SECTIONS.map((section) => section.id)))}>
                  Open every section
                </button>
              </div>
              {SECTIONS.map((section) => (
                <Section
                  key={section.id}
                  id={section.id}
                  number={section.number}
                  title={section.title}
                  summary={summaries[section.id]}
                  open={isOpen(section.id) || (printing && (section.id === "method" || section.id === "australia"))}
                  onToggle={() => toggle(section.id)}
                >
                  {renderSection(section.id)}
                </Section>
              ))}
            </div>
          )
        }
        disclosure={
          <div className="grid gap-4">
            <p className="max-w-[75ch] text-[13px] leading-5 text-ink-3">
              A generic calculator for exploring a move, in today&apos;s dollars, with every assumption open to change. It isn&apos;t a basis for deciding on a financial product, and it isn&apos;t migration advice. Purpose, limits and assumptions are in{" "}
              <button type="button" className={textLink} onClick={() => goTo("method")}>
                section 9
              </button>
              .
            </p>
            <UniversalDisclosure financialYear="FY 2026-27" />
          </div>
        }
      />
      <span role="status" className="sr-only">
        {data && !main.running ? `${isNegative(data.result.net) ? "Staying" : "Leaving"} is ahead by ${shortDollars(data.result.net.replace("-", ""))}` : ""}
      </span>
    </>
  );
}
