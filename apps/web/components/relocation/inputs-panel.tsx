"use client";

import type { ReactNode } from "react";
import { MoneyField, SegmentedControl, SelectField, ToggleField } from "@paymentcalcs/calculation-ui";
import { PROFILE_IDS, type ProfileId, type StrategyId } from "@paymentcalcs/engine-relocation";
import type { MainPayload } from "../../lib/relocation/protocol";
import { PROFILE_COPY, STRATEGY_COPY } from "../../lib/relocation/copy";
import { dollars, localMoney, shortDollars } from "../../lib/relocation/format";
import {
  STRATEGY_IDS,
  currentStrategy,
  withStrategy,
  type FieldErrors,
  type FieldKey,
  type FormState,
} from "../../lib/relocation/state";
import { AdvancedGroup, NumberField } from "../breadth/advanced-group";
import { quietButton } from "./parts";

type TextKey = { [K in keyof FormState]: FormState[K] extends boolean ? never : K }[keyof FormState];
type SwitchKey = Exclude<keyof FormState, TextKey>;

const isZero = (value: string): boolean => /^[\s$,0.]*$/.test(value);
const amountOf = (value: string): number => Number(value.replace(/[$,\s]/g, "")) || 0;

export function InputsPanel({
  state,
  onChange,
  errors,
  data,
  onProfile,
  onClear,
}: {
  state: FormState;
  onChange: (change: Partial<FormState>) => void;
  errors: FieldErrors;
  data: MainPayload | null;
  onProfile: (profile: ProfileId) => void;
  onClear: () => void;
}) {
  const id = (key: string): string => `la-${key}`;
  const money = (key: Extract<TextKey, FieldKey>, label: string, description?: string, optional = false) => (
    <MoneyField
      key={key}
      id={id(key)}
      label={label}
      {...(description ? { description } : {})}
      value={state[key]}
      onChange={(raw) => onChange({ [key]: raw })}
      error={errors[key]}
      placeholder={optional ? "Estimated" : "0"}
    />
  );
  const number = (key: Extract<TextKey, FieldKey>, label: string, unit?: string, description?: string) => (
    <NumberField
      key={key}
      id={id(key)}
      label={label}
      {...(unit ? { unit } : {})}
      {...(description ? { description } : {})}
      value={state[key]}
      onChange={(raw) => onChange({ [key]: raw })}
      error={errors[key]}
      inputMode={unit === "%" ? "decimal" : "numeric"}
    />
  );
  const choose = <T extends string>(key: TextKey, label: string, options: Array<{ value: T; label: string }>, description?: string) => (
    <SelectField
      key={key}
      id={id(key)}
      label={label}
      value={state[key] as T}
      onChange={(value) => onChange({ [key]: value })}
      options={options}
      {...(description ? { description } : {})}
    />
  );
  const toggle = (key: SwitchKey, label: string, description?: string) => (
    <ToggleField
      key={key}
      id={id(key)}
      label={label}
      {...(description ? { description } : {})}
      checked={state[key]}
      onChange={(checked) => onChange({ [key]: checked })}
    />
  );
  const pair = (children: ReactNode) => <div className="grid items-end gap-4 @sm:grid-cols-2">{children}</div>;
  const years = (key: Extract<TextKey, FieldKey>, label = "Year bought") => number(key, label);

  const strategy = currentStrategy(state);
  const couple = state.adults === "2";
  const kids = !isZero(state.childrenInSchool);
  const hasHome = !isZero(state.homeValue);
  const hasProperty = !isZero(state.propertyValue);
  const hasCompany = !isZero(state.companyValue);
  const hasTrust = !isZero(state.trustAssets);
  const place = data?.destination;
  const routes = data && data.destination.code === state.destination ? data.routes : [];
  const regimes = data && data.destination.code === state.destination ? data.regimes : [];
  const route = routes.find((entry) => entry.id === data?.routeId);
  const total = (...keys: Array<Extract<TextKey, FieldKey>>): string =>
    shortDollars(String(Math.round(keys.reduce((sum, key) => sum + amountOf(state[key]), 0))));
  const remittance = data && [place?.investment, ...regimes.map((entry) => entry.investment)].some(
    (set) => set && Object.values(set).some((entry) => entry !== null && typeof entry === "object" && "kind" in entry && entry.kind === "remittance"),
  );

  return (
    <div className="grid min-w-0 gap-6">
      <div className="grid gap-3">
        <span id={id("profile-label")} className="font-mono text-[11px] uppercase tracking-[0.14em] text-ink-2">
          Start from a household
        </span>
        <div role="group" aria-labelledby={id("profile-label")} className="grid gap-px border border-hairline bg-hairline">
          {PROFILE_IDS.map((profile) => {
            const active = state.profile === profile;
            return (
              <button
                key={profile}
                type="button"
                aria-pressed={active}
                onClick={() => onProfile(profile)}
                className={`grid gap-0.5 px-4 py-3 text-left focus-visible:z-10 focus-visible:outline-3 focus-visible:outline-offset-[-3px] focus-visible:outline-focus ${active ? "bg-ink text-canvas" : "bg-surface hover:bg-surface-2"}`}
              >
                <span className={`text-[14px] font-bold ${active ? "" : "text-ink"}`}>{PROFILE_COPY[profile].name}</span>
                <span className={`text-[12px] leading-4 ${active ? "" : "text-ink-3"}`}>{PROFILE_COPY[profile].summary}</span>
              </button>
            );
          })}
        </div>
      </div>

      <SelectField
        id={id("destination")}
        label="Destination"
        value={state.destination}
        onChange={(destination) => onChange({ destination, route: "", regime: "" })}
        options={(data?.destinations ?? [{ code: state.destination, name: "Loading…" }]).map((entry) => ({ value: entry.code, label: entry.name }))}
      />
      <SelectField
        id={id("route")}
        label="Way in"
        value={data?.routeId ?? ""}
        onChange={(value) => onChange({ route: value })}
        options={routes.length > 0 ? routes.map((entry) => ({ value: entry.id, label: entry.name })) : [{ value: "", label: "Loading…" }]}
      />
      {route ? <p className="-mt-3 text-[13px] leading-5 text-ink-3">{route.summary}</p> : null}
      {regimes.length > 0 ? (
        <>
          <SelectField
            id={id("regime")}
            label="Newcomer tax concession"
            value={state.regime}
            onChange={(value) => onChange({ regime: value })}
            options={[{ value: "", label: "Ordinary rules" }, ...regimes.map((entry) => ({ value: entry.id, label: entry.name }))]}
          />
          {data?.regime && data.regime.id === state.regime ? (
            <p className="-mt-3 border-l-2 border-warn pl-3 text-[13px] leading-5 text-ink-2">
              Only if you qualify: {data.regime.eligibility}
            </p>
          ) : null}
        </>
      ) : null}

      <SelectField
        id={id("strategy")}
        label="Leaving plan"
        value={strategy}
        onChange={(value) => {
          if (value !== "custom") onChange(withStrategy(state, value as StrategyId));
        }}
        options={[...STRATEGY_IDS, ...(strategy === "custom" ? (["custom"] as const) : [])].map((entry) => ({ value: entry, label: STRATEGY_COPY[entry].name }))}
      />
      <p className="-mt-3 text-[13px] leading-5 text-ink-3">{STRATEGY_COPY[strategy].summary}</p>

      {pair(
        <>
          <div className="grid min-w-0 content-start gap-1.5">
            <label htmlFor={id("departure")} className="font-mono text-[11px] uppercase tracking-[0.14em] text-ink-2">
              Month you leave
            </label>
            <input
              id={id("departure")}
              type="month"
              value={state.departure}
              min={data?.asOf}
              max="2060-12"
              onChange={(event) => {
                if (event.target.value) onChange({ departure: event.target.value });
              }}
              aria-invalid={errors.departure ? true : undefined}
              aria-describedby={errors.departure ? id("departure-error") : undefined}
              className="nexus-input min-h-11 w-full min-w-0 bg-surface px-3 font-mono text-[14px] tabular-nums text-ink outline-none focus:border-focus [[data-theme=dark]_&]:[color-scheme:dark]"
            />
            {errors.departure ? (
              <p id={id("departure-error")} role="alert" className="text-[12px] leading-5 text-error">
                {errors.departure}
              </p>
            ) : null}
          </div>
          {choose("yearsAway", "Years away", ["3", "5", "6", "10", "15", "20"].map((value) => ({ value, label: `${value} years` })))}
        </>,
      )}

      <AdvancedGroup legend="Leaving plan details" hint="The plan above fills these in. Change one and it becomes your own plan.">
        {choose("planShares", "Shares", [
          { value: "pay", label: "Pay the tax on leaving" },
          { value: "defer-return", label: "Put it off, sell after returning" },
          { value: "defer-sell", label: "Put it off, sell while abroad" },
        ])}
        {state.planShares === "pay" ? toggle("planReplaceShares", "Sell and rebuy outside Australia", "Ends Australian withholding on future dividends") : null}
        {choose("planHome", "Family home", [
          { value: "sell", label: "Sell before leaving" },
          { value: "rent-return", label: "Let it, sell after returning" },
          { value: "sell-abroad", label: "Let it, sell while abroad" },
        ])}
        {choose("planProperty", "Investment property", [
          { value: "sell", label: "Sell before leaving" },
          { value: "keep", label: "Keep it to the end" },
          { value: "sell-abroad", label: "Sell at the end while abroad" },
        ])}
        {toggle("returnsToAustralia", "Return to Australia at the end", "Resets most assets to market value for Australian tax")}
        {choose("saleProceeds", "Property sale money", [
          { value: "invest", label: "Invest in international shares" },
          { value: "cash", label: "Keep as cash" },
        ])}
        {number("cashInAustralia", "Cash left in Australian banks", "%")}
      </AdvancedGroup>

      <AdvancedGroup legend={`Household: ${couple ? "2 adults" : "1 adult"}, ${state.childrenInSchool || "0"} at school`}>
        <SegmentedControl label="Adults" value={state.adults} onChange={(adults) => onChange({ adults })} options={[{ value: "1", label: "One adult" }, { value: "2", label: "Two adults" }]} />
        {choose("citizenship", "Citizenship", (data?.citizenships ?? [{ code: state.citizenship, name: "Loading…" }]).map((entry) => ({ value: entry.code, label: entry.name })), "Sets where you can live without a visa")}
        {choose("australianStatus", "Status in Australia", [
          { value: "citizen", label: "Australian citizen" },
          { value: "permanent-resident", label: "Permanent resident" },
          { value: "other", label: "Another visa" },
        ])}
        {toggle("temporaryResident", "Temporary resident for tax", "Only for some temporary visa holders. Removes most of the tax on leaving.")}
        {number("childrenInSchool", "Children at school")}
        {kids ? (
          <>
            {number("childrenStartingUniversity", "Of them, starting university while away")}
            {!isZero(state.childrenStartingUniversity) ? (
              <>
                {pair(<>{number("firstUniversityYear", "First university year", "yr", "1 is your first year away")}{number("degreeYears", "Length of degree", "yrs")}</>)}
                {money("universityAustralia", "University cost in Australia, a year each")}
                {money("universityAbroad", "University cost abroad, a year each")}
              </>
            ) : null}
          </>
        ) : null}
      </AdvancedGroup>

      <AdvancedGroup legend={`Pay: ${total("income1", ...(couple ? (["income2"] as const) : []))} a year`}>
        {money("income1", couple ? "Your pay in Australia" : "Pay in Australia", "Before tax, each year")}
        {couple ? money("income2", "Your partner's pay in Australia") : null}
        {toggle("sameIncomeAbroad", "Same pay abroad", "Switch off to enter pay abroad in Australian dollars")}
        {!state.sameIncomeAbroad ? (
          <>
            {money("incomeAbroad1", couple ? "Your pay abroad" : "Pay abroad")}
            {couple ? money("incomeAbroad2", "Your partner's pay abroad") : null}
          </>
        ) : null}
        {couple ? toggle("splitInvestments", "Share investment income equally") : null}
      </AdvancedGroup>

      <AdvancedGroup legend={`Shares and cash: ${total("auValue", "intlValue", "cash")}`} hint="Leave the 30 June 2027 value empty to estimate it from the growth rate.">
        {money("auValue", "Australian shares, value now")}
        {!isZero(state.auValue) ? (
          <>
            {money("auCost", "What they cost you")}
            {pair(<>{years("auYear")}{number("auYield", "Dividend yield", "%")}</>)}
            {number("frankedShare", "Share of dividends franked", "%")}
            {money("au2027", "Value on 30 June 2027", undefined, true)}
          </>
        ) : null}
        {money("intlValue", "International shares, value now")}
        {!isZero(state.intlValue) ? (
          <>
            {money("intlCost", "What they cost you")}
            {pair(<>{years("intlYear")}{number("intlYield", "Dividend yield", "%")}</>)}
            {money("intl2027", "Value on 30 June 2027", undefined, true)}
            {state.destination.startsWith("us") ? money("australianFunds", "Held through Australian funds or ETFs", "Taxed differently in the United States") : null}
          </>
        ) : null}
        {number("realisedShare", "Growth sold and rebought each year", "%")}
        {toggle("tradingAccount", "Taxed as a share trader", "Gains are taxed in full, with no discount or indexing")}
        {pair(<>{money("cash", "Cash")}{number("cashRate", "Interest rate", "%")}</>)}
      </AdvancedGroup>

      <AdvancedGroup legend={`Australian property: ${total("homeValue", "propertyValue")}`} hint="Leave the 30 June 2027 value empty to estimate it from the growth rate.">
        {money("homeValue", "Family home, value now", "Enter 0 if you rent")}
        {hasHome ? (
          <>
            {pair(<>{money("homeCost", "What it cost you")}{years("homeYear")}</>)}
            {money("home2027", "Value on 30 June 2027", undefined, true)}
          </>
        ) : null}
        {money("propertyValue", "Investment property, value now")}
        {hasProperty ? (
          <>
            {pair(<>{money("propertyCost", "What it cost you")}{years("propertyYear")}</>)}
            {money("property2027", "Value on 30 June 2027", undefined, true)}
          </>
        ) : null}
        {hasHome || hasProperty ? (
          <>
            {number("rentalYield", "Rent after costs, as a share of value", "%", "Before land tax")}
            {toggle("nswLandTax", "Charge New South Wales land tax")}
            {state.nswLandTax ? number("landShare", "Land as a share of value", "%") : null}
          </>
        ) : null}
      </AdvancedGroup>

      <AdvancedGroup legend={`Company and trust: ${total("companyValue", "trustAssets")}`}>
        {money("companyValue", "Private company shares, value now")}
        {hasCompany ? (
          <>
            {pair(<>{money("companyCost", "What they cost you")}{years("companyYear", "Year acquired")}</>)}
            {money("companyDividends", "Franked dividends to you, a year")}
            {money("company2027", "Value on 30 June 2027", undefined, true)}
          </>
        ) : null}
        {money("trustAssets", "Family trust, net assets")}
        {hasTrust ? (
          <>
            {money("trustGains", "Untaxed gains inside the trust")}
            {money("trustDistributions", "Distributions to you, a year")}
            {choose("trustPlan", "Trust control", [
              { value: "keep", label: "Stays in Australia" },
              { value: "move", label: "Moves overseas" },
            ])}
          </>
        ) : null}
        <p className="text-[12px] leading-5 text-ink-3">Super isn&apos;t calculated here. Section 3 explains what happens to it.</p>
      </AdvancedGroup>

      <AdvancedGroup legend={`Living costs: ${state.includeLiving ? "included" : "left out"}`}>
        {toggle("includeLiving", "Include living costs", "Leaving them out hides the cost of housing after you sell your home")}
        {state.includeLiving ? (
          <>
            {money("spending", "Household spending in Australia, a year", "Without housing or school fees")}
            {hasHome
              ? number("homeRentalYield", "What your home would rent for", "%", "Yearly rent as a share of its value")
              : money("rentInAustralia", "Rent you pay in Australia, a year")}
            {choose("rentBasis", "Home you would rent abroad", [
              { value: "own-home", label: "Similar to your home now" },
              { value: "typical-home", label: "A typical family home" },
            ])}
            {money("rentAbroad", "Or your own rent abroad, a year", data?.result.living.rentUsed ? `${dollars(data.result.living.rentUsed)} is used now` : undefined, true)}
            {kids ? (
              <>
                {money("schoolFeeAustralia", "School fees in Australia, a year each")}
                {choose("schoolBasis", "School fees abroad", [
                  { value: "published", label: "A published international school fee" },
                  { value: "same", label: "Same as you pay now" },
                ])}
                {money("schoolFeeAbroad", "Or your own fee abroad, a year each", data ? `${dollars(data.result.living.schoolFeeUsed)} is used now` : undefined, true)}
              </>
            ) : null}
          </>
        ) : null}
      </AdvancedGroup>

      <AdvancedGroup legend="Moving costs and options abroad">
        {money("relocation", "Relocation and advice", "One-off, on top of visa fees")}
        {route?.minimumCapital ? (
          <>
            <p className="text-[13px] leading-5 text-ink-2">This route ties up {localMoney(route.minimumCapital)}.</p>
            {number("lockedCapitalRate", "Yearly cost of tying it up", "%")}
          </>
        ) : null}
        {remittance ? number("remittedShare", "Foreign income you bring in", "%", "Only this part is taxed under some countries' rules") : null}
      </AdvancedGroup>

      <AdvancedGroup legend="Growth and inflation" hint="Yearly rates before inflation. These are starting points to change, not forecasts.">
        {pair(<>{number("auGrowth", "Australian shares", "%")}{number("intlGrowth", "International shares", "%")}</>)}
        {pair(<>{number("propertyGrowth", "Australian property", "%")}{number("cpi", "Inflation", "%")}</>)}
        {number("sellingCostRate", "Property selling costs", "%")}
        {toggle("settleAtEnd", "Sell everything at the end, on both sides", "Off leaves tax on unsold assets out of the result")}
      </AdvancedGroup>

      <button type="button" className={quietButton} onClick={onClear}>
        Clear all amounts
      </button>
    </div>
  );
}
