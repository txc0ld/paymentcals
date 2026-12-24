import {
  STRATEGY_IDS,
  applyStrategy,
  compareIncomeMix,
  defaultRoute,
  exchangeRate,
  hasRightToLive,
  num,
  passportEase,
  profileInput,
  residencyEase,
  routesFor,
  runRelocation,
  schoolScore,
  selectableRegimes,
  PROFILE_IDS,
  type AuRules,
  type D,
  type IncomeMix,
  type ModelRules,
  type RelocationInput,
  type RelocationResult,
} from "@paymentcalcs/engine-relocation";
import type { SourceRecordV1 } from "@paymentcalcs/calculation-core";
import { resolveRulePack, type ResolveQuery, type RulePackV1 } from "@paymentcalcs/rule-schema";
import {
  allAuRulePacks,
  auIntegrityManifest,
  type DepartureRules,
  type IncomeTaxRules,
  type MedicareRules,
} from "@paymentcalcs/rules-au";
import {
  allRelocationPacks,
  relocationIntegrityManifest,
  type Citizenship,
  type CrossCountryRules,
  type DestinationRulePack,
  type DestinationRules,
} from "@paymentcalcs/rules-relocation";
import type {
  Aud,
  CompareRow,
  JobRequest,
  JobResults,
  LeadersPayload,
  MainPayload,
  MixRow,
  PlaceFacts,
  SResult,
  ScenarioPayload,
  StrategyRow,
} from "./protocol";
import { parseState, type FormState } from "./state";

/**
 * Everything the relocation worker computes. Kept free of worker globals so
 * the page can fall back to the main thread and tests can call it directly.
 */

export class RulesUnavailable extends Error {}
export class InputInvalid extends Error {}

interface Loaded {
  au: AuRules;
  crossCountry: CrossCountryRules;
  destinations: DestinationRulePack[];
  australianSources: SourceRecordV1[];
  crossCountrySources: SourceRecordV1[];
  sharedPackIds: string[];
  draft: boolean;
}

const cache = new Map<string, Promise<Loaded>>();

async function resolve(packs: readonly RulePackV1[], manifest: Record<string, string>, query: ResolveQuery) {
  const outcome = await resolveRulePack(packs, manifest, query);
  if (!outcome.ok) throw new RulesUnavailable(outcome.reason);
  return outcome;
}

/** Fail closed: a missing or altered Australian or cross-country pack stops everything. */
export function loadRules(allowDraftRules: boolean, asOf: string): Promise<Loaded> {
  const key = `${allowDraftRules}|${asOf}`;
  let loading = cache.get(key);
  if (!loading) {
    const valuationDate = `${asOf}-28`;
    loading = (async () => {
      const au = { jurisdiction: "AU", valuationDate, allowDraftRules };
      const [incomeTax, medicare, departure, crossCountry] = await Promise.all([
        resolve(allAuRulePacks, auIntegrityManifest, { ...au, domain: "income-tax" }),
        resolve(allAuRulePacks, auIntegrityManifest, { ...au, domain: "medicare" }),
        resolve(allAuRulePacks, auIntegrityManifest, { ...au, domain: "departure-tax" }),
        resolve(allRelocationPacks, relocationIntegrityManifest, {
          domain: "relocation-cross-country",
          jurisdiction: "ZZ",
          valuationDate,
          allowDraftRules,
        }),
      ]);
      const outcomes = await Promise.all(
        allRelocationPacks
          .filter((pack) => pack.domain === "relocation-destination")
          .map((pack) =>
            resolveRulePack(allRelocationPacks, relocationIntegrityManifest, {
              domain: pack.domain,
              jurisdiction: pack.jurisdiction,
              subdivision: pack.subdivision,
              valuationDate,
              allowDraftRules,
            }),
          ),
      );
      // A destination whose rules don't resolve is left out, never guessed.
      const usable = outcomes.flatMap((outcome) => (outcome.ok ? [outcome] : []));
      if (usable.length === 0) throw new RulesUnavailable("no destination rules are available");
      return {
        au: {
          incomeTax: incomeTax.pack.rules as IncomeTaxRules,
          medicare: medicare.pack.rules as MedicareRules,
          departure: departure.pack.rules as DepartureRules,
        },
        crossCountry: crossCountry.pack.rules as CrossCountryRules,
        australianSources: [...departure.pack.sources, ...incomeTax.pack.sources, ...medicare.pack.sources],
        crossCountrySources: crossCountry.pack.sources,
        sharedPackIds: [incomeTax, medicare, departure, crossCountry].map((outcome) => outcome.pack.rulePackId),
        destinations: usable
          .map((outcome) => outcome.pack as DestinationRulePack)
          .sort((a, b) => a.rules.name.localeCompare(b.rules.name)),
        draft: [incomeTax, medicare, departure, crossCountry, ...usable].some((outcome) => outcome.draft),
      };
    })();
    loading.catch(() => cache.delete(key));
    cache.set(key, loading);
  }
  return loading;
}

const aud = (value: D): Aud => {
  const text = value.toFixed(0);
  return text === "-0" ? "0" : text;
};

const mapAud = <K extends string>(record: Record<K, D>): Record<K, Aud> =>
  Object.fromEntries(Object.entries(record).map(([key, value]) => [key, aud(value as D)])) as Record<K, Aud>;

function serialise(result: RelocationResult): SResult {
  const { living, setup } = result;
  return {
    net: aud(result.net),
    components: mapAud({ ...result.components }),
    upfrontCost: aud(result.upfrontCost),
    upfrontShare: result.startingWealth.isZero() ? "0" : result.upfrontCost.div(result.startingWealth).times(100).toFixed(1),
    averageBenefit: aud(result.averageBenefit),
    breakEvenYear: result.breakEvenYear,
    years: result.years.map((row) => ({
      year: row.year,
      endsIn: row.endsIn,
      regime: row.regime,
      leaveTax: aud(row.destinationTax.plus(row.australianTax).plus(row.landTax) as D),
      ...mapAud({
        stayTax: row.stayTax,
        destinationTax: row.destinationTax,
        australianTax: row.australianTax,
        landTax: row.landTax,
        workIncome: row.workIncome,
        investmentIncome: row.investmentIncome,
        livingCosts: row.livingCosts,
        lockedCapital: row.lockedCapital,
        taxSaved: row.taxSaved,
        benefit: row.benefit,
        assetGrowth: row.assetGrowth,
        position: row.position,
      }),
    })),
    exitTax: aud(result.exitTax),
    exitItems: result.exitItems.map((item) => ({
      id: item.id,
      treatment: item.treatment,
      ...mapAud({ value: item.value, earlierGain: item.earlierGain, laterGain: item.laterGain, tax: item.tax, sellingCosts: item.sellingCosts }),
    })),
    closing: mapAud({ ...result.closing }),
    destinationTax: mapAud({ ...result.firstYearDestinationTax }),
    living: {
      stay: mapAud({ ...living.stay }),
      leave: mapAud({ ...living.leave }),
      rentUsed: living.rentUsed === null ? null : aud(living.rentUsed),
      schoolFeeUsed: aud(living.schoolFeeUsed),
    },
    setup: mapAud({ ...setup }),
    startingWealth: aud(result.startingWealth),
    homeTaxAtRisk: result.homeTaxAtRisk === null ? null : aud(result.homeTaxAtRisk),
    flags: result.flags,
  };
}

const citizenshipOf = (state: FormState, crossCountry: CrossCountryRules): Citizenship | undefined =>
  crossCountry.citizenships.find((entry) => entry.code === state.citizenship);

function factsFor(code: string, crossCountry: CrossCountryRules): PlaceFacts {
  const place = crossCountry.places.find((entry) => entry.code === code);
  const sydney = crossCountry.places.find((entry) => entry.code === "au");
  const usd = exchangeRate("USD", crossCountry);
  const rent = place?.familyRentUsd ? num(place.familyRentUsd) : null;
  return {
    dailyCostRatio: place?.dailyCostRatio ?? null,
    dailyCostBasis: place?.dailyCostBasis ?? "none",
    dailyCostPlace: place?.dailyCostPlace ?? "",
    rentRatio: rent && sydney?.familyRentUsd ? rent.div(num(sydney.familyRentUsd)).toFixed(3) : null,
    familyRent: rent ? aud(rent.div(usd) as D) : null,
    familyRentBasis: place?.familyRentBasis ?? "none",
    pisa: place?.pisa
      ? { year: place.pisa.year, mathematics: place.pisa.mathematics, reading: place.pisa.reading, science: place.pisa.science }
      : null,
  };
}

const worksAbroad = (state: FormState): boolean =>
  !/^0*(\.0*)?$/.test((state.sameIncomeAbroad ? state.income1 : state.incomeAbroad1).replace(/[$,\s]/g, "")) ||
  (state.adults === "2" && !/^0*(\.0*)?$/.test((state.sameIncomeAbroad ? state.income2 : state.incomeAbroad2).replace(/[$,\s]/g, "")));

function inputFor(state: FormState, asOf: string, destination: DestinationRules, routeId: string): RelocationInput {
  const parsed = parseState({ ...state, destination: destination.code }, asOf, routeId);
  if (!parsed.ok) throw new InputInvalid("Some entries need attention.");
  const { input } = parsed;
  // A concession chosen for one country never carries over to another.
  if (!destination.regimes.some((regime) => regime.id === input.regimeId)) input.regimeId = null;
  return input;
}

/** The concession that leaves this household best off, or none. */
function withLowestTaxRegime(input: RelocationInput, rules: ModelRules): { input: RelocationInput; result: RelocationResult } {
  let chosen = { input: { ...input, regimeId: null } as RelocationInput, result: runRelocation({ ...input, regimeId: null }, rules, { everyYear: false }) };
  for (const regime of selectableRegimes(rules.destination)) {
    const candidate = { ...input, regimeId: regime.id };
    const result = runRelocation(candidate, rules, { everyYear: false });
    if (result.net.greaterThan(chosen.result.net)) chosen = { input: candidate, result };
  }
  return chosen;
}

const pause = (): Promise<void> => new Promise((done) => setTimeout(done, 0));

type Stopped = () => boolean;
class Superseded extends Error {}

export async function runJob<K extends JobRequest["kind"]>(
  request: JobRequest & { kind: K },
  stopped: Stopped = () => false,
): Promise<JobResults[K]> {
  const loaded = await loadRules(request.allowDraftRules, request.asOf);
  const { state, asOf } = request;
  const { crossCountry, destinations, au } = loaded;
  const citizenship = citizenshipOf(state, crossCountry);
  const rulesFor = (destination: DestinationRules): ModelRules => ({ au, destination, crossCountry });
  const breathe = async (): Promise<void> => {
    await pause();
    if (stopped()) throw new Superseded("superseded");
  };
  const routeFor = (destination: DestinationRules) => {
    const routes = routesFor(destination, citizenship);
    if (destination.code === state.destination) {
      const picked = routes.find((route) => route.id === state.route);
      if (picked) return picked;
    }
    return defaultRoute(destination, citizenship, worksAbroad(state));
  };

  switch (request.kind) {
    case "main": {
      const pack = destinations.find((entry) => entry.rules.code === state.destination) ?? destinations[0]!;
      const destination = pack.rules;
      const rules = rulesFor(destination);
      const route = routeFor(destination);
      const input = inputFor(state, asOf, destination, route.id);
      const result = runRelocation(input, rules);
      const strategies: StrategyRow[] = STRATEGY_IDS.map((id) => {
        const plan = applyStrategy(input.plan, id);
        const outcome = runRelocation({ ...input, plan }, rules);
        return {
          id,
          net: aud(outcome.net),
          exitTax: aud(outcome.exitTax),
          upfrontCost: aud(outcome.upfrontCost),
          averageBenefit: aud(outcome.averageBenefit),
          closing: aud(outcome.components.closingTax.plus(outcome.components.closingSellingCosts) as D),
          breakEvenYear: outcome.breakEvenYear,
          positions: outcome.years.map((row) => aud(row.position)),
        };
      });
      const payload: MainPayload = {
        asOf,
        draft: loaded.draft,
        destination,
        destinationSources: pack.sources,
        australianSources: loaded.australianSources,
        crossCountrySources: loaded.crossCountrySources,
        rulePackIds: [...loaded.sharedPackIds, pack.rulePackId],
        retrievedAt: pack.sources.map((source) => source.retrievedAt.slice(0, 10)).sort().at(-1) ?? "",
        destinations: destinations.map(({ rules: entry }) => ({ code: entry.code, name: entry.name, region: entry.region })),
        citizenships: crossCountry.citizenships.map(({ code, name }) => ({ code, name })),
        citizenship: citizenship ?? null,
        routes: routesFor(destination, citizenship),
        routeId: route.id,
        regimes: selectableRegimes(destination),
        regime: destination.regimes.find((regime) => regime.id === input.regimeId) ?? null,
        facts: factsFor(destination.code, crossCountry),
        sydney: factsFor("au", crossCountry),
        exchangeRate: exchangeRate(destination.currency, crossCountry).toString(),
        exchangeDate: crossCountry.exchangeRates.date,
        result: serialise(result),
        strategies,
      };
      return payload as JobResults[K];
    }

    case "compare": {
      const rows: CompareRow[] = [];
      for (const { rules: destination } of destinations) {
        await breathe();
        const rules = rulesFor(destination);
        const route = routeFor(destination);
        let input = inputFor(state, asOf, destination, route.id);
        if (state.compareConcessions) input = withLowestTaxRegime(input, rules).input;
        const result = runRelocation(input, rules);
        const passport = passportEase(destination, citizenship);
        const facts = factsFor(destination.code, crossCountry);
        rows.push({
          code: destination.code,
          name: destination.name,
          region: destination.region,
          routeName: route.name,
          regime: result.regime?.name ?? null,
          net: aud(result.net),
          upfrontCost: aud(result.upfrontCost),
          capital: aud(result.setup.capital),
          firstYearTax: aud(result.firstYear.destinationTax.plus(result.firstYear.australianTax).plus(result.firstYear.landTax) as D),
          taxSaved: aud(result.firstYear.taxSaved),
          averageBenefit: aud(result.averageBenefit),
          breakEvenYear: result.breakEvenYear,
          treaty: destination.treatyWithAustralia.status,
          ease: residencyEase(destination, route, citizenship, crossCountry).score,
          passport: passport.score,
          passportYears: yearsLabel(passport.yearsMin, passport.yearsMax),
          yearsToPermanentResidence: hasRightToLive(citizenship, destination.code) ? 0 : destination.settlement.yearsToPermanentResidence,
          dual: destination.settlement.dualCitizenship,
          facts,
          schoolScore: schoolScore(destination.code, crossCountry),
          livingKnown: !result.flags.includes("living-costs-missing"),
          confidence: destination.incomeTax.confidence,
          noLocalWork: result.flags.includes("no-local-work"),
        });
      }
      return rows as JobResults[K];
    }

    case "scenarios": {
      const selected = destinations.find((entry) => entry.rules.code === state.destination) ?? destinations[0]!;
      const rules = rulesFor(selected.rules);
      const base = inputFor(state, asOf, selected.rules, routeFor(selected.rules).id);
      const net = (change: Partial<RelocationInput>): Aud => aud(runRelocation({ ...base, ...change }, rules, { everyYear: false }).net);
      const pay = (factor: string): RelocationInput["income"] => ({
        ...base.income,
        person1Abroad: num(base.income.person1Abroad).times(num(factor)).toFixed(2),
        person2Abroad: num(base.income.person2Abroad).times(num(factor)).toFixed(2),
      });
      const growth = (by: string): RelocationInput["assumptions"] => ({
        ...base.assumptions,
        australianShareGrowth: num(base.assumptions.australianShareGrowth).plus(num(by)).toString(),
        internationalShareGrowth: num(base.assumptions.internationalShareGrowth).plus(num(by)).toString(),
      });
      const dearer: ModelRules = {
        ...rules,
        crossCountry: {
          ...crossCountry,
          exchangeRates: {
            ...crossCountry.exchangeRates,
            perAud: crossCountry.exchangeRates.perAud.map((row) =>
              row.currency === "AUD" ? row : { ...row, rate: num(row.rate).times(num("0.85")).toFixed(6) },
            ),
          },
        },
      };
      const payload: ScenarioPayload = {
        sensitivities: [
          { id: "base", net: net({}) },
          { id: "no-living", net: net({ living: { ...base.living, include: !base.living.include } }) },
          { id: "half-pay", net: net({ income: pay("0.5") }) },
          { id: "no-pay", net: net({ income: pay("0") }) },
          { id: "retired", net: net({ income: { ...pay("0"), person1: "0", person2: "0" } }) },
          { id: "share-low", net: net({ assumptions: growth("-0.02") }) },
          { id: "share-high", net: net({ assumptions: growth("0.02") }) },
          { id: "dear-aud", net: aud(runRelocation(base, dearer, { everyYear: false }).net) },
          { id: "unsettled", net: net({ assumptions: { ...base.assumptions, settleAtEnd: !base.assumptions.settleAtEnd } }) },
        ],
        property: [],
        grid: [],
      };
      const growths = ["0", "0.03", "0.06"];
      for (const { rules: destination } of destinations) {
        await breathe();
        const own = rulesFor(destination);
        let input = inputFor(state, asOf, destination, routeFor(destination).id);
        if (state.compareConcessions) input = withLowestTaxRegime(input, own).input;
        const at = (change: Partial<RelocationInput>): Aud => aud(runRelocation({ ...input, ...change }, own, { everyYear: false }).net);
        payload.grid.push({
          code: destination.code,
          name: destination.name,
          property: growths.map((rate) => at({ assumptions: { ...input.assumptions, propertyGrowth: rate } })),
          strategies: Object.fromEntries(
            STRATEGY_IDS.map((id) => [id, at({ plan: applyStrategy(input.plan, id) })]),
          ) as ScenarioPayload["grid"][number]["strategies"],
        });
      }
      payload.property = growths.map((rate, index) => ({
        growth: rate,
        net: payload.grid.find((row) => row.code === selected.rules.code)!.property[index]!,
        ahead: payload.grid.filter((row) => !row.property[index]!.startsWith("-")).length,
      }));
      return payload as JobResults[K];
    }

    case "leaders": {
      const rows: LeadersPayload["rows"] = [];
      for (const profile of PROFILE_IDS) {
        const results = new Map(STRATEGY_IDS.map((id) => [id, [] as Array<{ code: string; name: string; net: D }>]));
        for (const { rules: destination } of destinations) {
          await breathe();
          const route = defaultRoute(destination, citizenship, true);
          const input = profileInput(profile, {
            asOf,
            departure: state.departure,
            destinationCode: destination.code,
            routeId: route.id,
          });
          for (const id of STRATEGY_IDS) {
            const result = runRelocation({ ...input, plan: applyStrategy(input.plan, id) }, rulesFor(destination), { everyYear: false });
            if (!result.flags.includes("living-costs-missing")) {
              results.get(id)!.push({ code: destination.code, name: destination.name, net: result.net });
            }
          }
        }
        for (const id of STRATEGY_IDS) {
          const sorted = results.get(id)!.sort((a, b) => b.net.comparedTo(a.net));
          rows.push({
            profile,
            strategy: id,
            top: sorted.slice(0, 3).map((entry) => ({ ...entry, net: aud(entry.net) })),
            ahead: sorted.filter((entry) => entry.net.greaterThan(0)).length,
          });
        }
      }
      return { rows, total: destinations.length } as JobResults[K];
    }

    case "mix": {
      const mix: IncomeMix = request.mix!;
      const rows: MixRow[] = [];
      for (const { rules: destination } of destinations) {
        await breathe();
        const route = routeFor(destination);
        const passport = passportEase(destination, citizenship);
        const outcome = compareIncomeMix(mix, destination, au, crossCountry);
        rows.push({
          code: destination.code,
          name: destination.name,
          region: destination.region,
          homeRate: outcome.homeRate,
          awayRate: outcome.awayRate,
          saved: aud(outcome.saved),
          regime: outcome.regime,
          ease: residencyEase(destination, route, citizenship, crossCountry).score,
          passport: passport.score,
          passportYears: yearsLabel(passport.yearsMin, passport.yearsMax),
          yearsToPermanentResidence: hasRightToLive(citizenship, destination.code) ? 0 : destination.settlement.yearsToPermanentResidence,
          dual: destination.settlement.dualCitizenship,
          routeName: route.name,
          capital: route.minimumCapital
            ? aud(num(route.minimumCapital.amount).div(exchangeRate(route.minimumCapital.currency, crossCountry)) as D)
            : "0",
        });
      }
      return rows as JobResults[K];
    }
  }
  throw new Error("Unknown job");
}

export const isSuperseded = (error: unknown): boolean => error instanceof Superseded;

function yearsLabel(low: number | null, high: number | null): string {
  if (low === null) return "No set path";
  return high === null || high === low ? `${low}` : `${low} to ${high}`;
}

