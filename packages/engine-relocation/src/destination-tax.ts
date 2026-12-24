import type {
  DestinationRules,
  IncomeTaxLayer,
  InvestmentTreatment,
  NewcomerRegime,
} from "@paymentcalcs/rules-relocation";
import { ONE, ZERO, bracketTax, max, min, num, positive, sum, type D } from "./math";

/** One adult's yearly income abroad, in Australian dollars. */
export interface AbroadIncome {
  wages: D;
  dividends: D;
  interest: D;
  rent: D;
  gains: D;
  /** Opening value and cost of shares outside Australia (deemed-return systems). */
  offshoreShares: { value: D; cost: D };
  /** Dividends on those shares; dropped when a deemed return applies instead. */
  offshoreDividends: D;
  /** Australian tax already taken on this person's Australian income. */
  australianTax: D;
  /** Australian-source part of dividends, interest and rent. */
  australianDividends: D;
  australianInterest: D;
  /** Part of `gains` Australia also taxed. */
  australianGains: D;
}

export const NO_ABROAD_INCOME: AbroadIncome = {
  wages: ZERO,
  dividends: ZERO,
  interest: ZERO,
  rent: ZERO,
  gains: ZERO,
  offshoreShares: { value: ZERO, cost: ZERO },
  offshoreDividends: ZERO,
  australianTax: ZERO,
  australianDividends: ZERO,
  australianInterest: ZERO,
  australianGains: ZERO,
};

export interface DestinationTaxOptions {
  regime: NewcomerRegime | null;
  /** Share of foreign income brought in, where only that is taxed. */
  remittedShare: D;
  /** Local currency per Australian dollar. */
  exchangeRate: D;
  /** Household net worth outside real estate, for yearly wealth taxes. */
  financialWealth: D;
}

export interface DestinationTaxResult {
  incomeTax: D;
  socialContributions: D;
  regimeCharge: D;
  wealthTax: D;
  foreignTaxCredit: D;
  total: D;
}

type InvestmentKind = "foreignDividends" | "foreignInterest" | "foreignRent" | "foreignShareGains";

interface LocalIncome {
  wages: D;
  contributions: D;
  dividends: D;
  interest: D;
  rent: D;
  gains: D;
  deemed: D;
}

function layerTax(base: D, layer: IncomeTaxLayer, incomeForTaper: D): D {
  let allowance = num(layer.allowance);
  if (layer.allowanceTaper) {
    const excess = positive(incomeForTaper.minus(num(layer.allowanceTaper.over)) as D);
    allowance = positive(allowance.minus(excess.times(num(layer.allowanceTaper.reductionPerUnit))) as D);
  }
  const tax = bracketTax(positive(base.minus(allowance) as D), layer.brackets).times(num(layer.multiplier));
  return positive(tax.minus(num(layer.credit)) as D);
}

function treatmentOf(rules: DestinationRules, regime: NewcomerRegime | null, kind: InvestmentKind): InvestmentTreatment {
  return regime?.investment[kind] ?? rules.investment[kind];
}

/** Income tax on one tax unit (a person, or a couple filing jointly), local currency. */
function unitIncomeTax(
  rules: DestinationRules,
  layers: readonly IncomeTaxLayer[],
  people: number,
  income: LocalIncome,
  options: DestinationTaxOptions,
): D {
  const { regime } = options;
  let ordinary = income.deemed;
  let tax = ZERO;

  if (regime?.employmentFlatRate) {
    tax = tax.plus(income.wages.times(num(regime.employmentFlatRate))) as D;
  } else {
    const deduction = rules.incomeTax.employmentDeduction;
    let taxableWages = income.wages;
    if (deduction && income.wages.greaterThan(0)) {
      const amount = max(
        num(deduction.minimum),
        min(num(deduction.maximum), income.wages.times(num(deduction.rate)) as D),
      );
      taxableWages = positive(taxableWages.minus(amount) as D);
    }
    if (rules.socialContributions.deductibleFromIncomeTax) {
      taxableWages = positive(taxableWages.minus(income.contributions) as D);
    }
    ordinary = ordinary.plus(taxableWages.times(ONE.minus(num(regime?.employmentExemptShare ?? "0")))) as D;
  }

  const scheduled: Array<{ amount: D; treatment: Extract<InvestmentTreatment, { kind: "schedule" }> }> = [];
  const items: Array<[InvestmentKind, D]> = [
    ["foreignDividends", income.dividends],
    ["foreignInterest", income.interest],
    ["foreignRent", income.rent],
    ["foreignShareGains", income.gains],
  ];
  for (const [kind, amount] of items) {
    if (amount.lessThanOrEqualTo(0)) continue;
    const treatment = treatmentOf(rules, regime, kind);
    if (treatment.kind === "exempt") continue;
    if (treatment.kind === "remittance") {
      ordinary = ordinary.plus(amount.times(options.remittedShare)) as D;
      continue;
    }
    const included = positive(
      amount.minus(num(treatment.annualExempt).times(people)).times(num(treatment.includedShare)) as D,
    );
    if (treatment.kind === "ordinary") ordinary = ordinary.plus(included) as D;
    else if (treatment.kind === "flat") tax = tax.plus(included.times(num(treatment.rate))) as D;
    else scheduled.push({ amount: included, treatment });
  }

  const scheduledTotal = sum(scheduled.map((item) => item.amount));
  const incomeForTaper = ordinary.plus(scheduledTotal) as D;
  for (const layer of layers) tax = tax.plus(layerTax(ordinary, layer, incomeForTaper)) as D;

  // Any allowance ordinary income leaves unused shelters the scheduled income.
  const allowance = layers[0] ? num(layers[0].allowance) : ZERO;
  let unusedAllowance = positive(allowance.minus(ordinary) as D);
  let stackedBase = positive(ordinary.minus(allowance) as D);
  for (const { amount, treatment } of scheduled) {
    if (!treatment.stackedOnOrdinary) {
      tax = tax.plus(bracketTax(amount.div(people) as D, treatment.brackets).times(people)) as D;
      continue;
    }
    const sheltered = min(unusedAllowance, amount);
    unusedAllowance = unusedAllowance.minus(sheltered) as D;
    const taxable = amount.minus(sheltered) as D;
    // Joint filers get twice the single thresholds.
    const from = stackedBase.div(people) as D;
    const to = stackedBase.plus(taxable).div(people) as D;
    tax = tax.plus(bracketTax(to, treatment.brackets).minus(bracketTax(from, treatment.brackets)).times(people)) as D;
    stackedBase = stackedBase.plus(taxable) as D;
  }
  return tax;
}

const combine = (a: LocalIncome, b: LocalIncome): LocalIncome => ({
  wages: a.wages.plus(b.wages) as D,
  contributions: a.contributions.plus(b.contributions) as D,
  dividends: a.dividends.plus(b.dividends) as D,
  interest: a.interest.plus(b.interest) as D,
  rent: a.rent.plus(b.rent) as D,
  gains: a.gains.plus(b.gains) as D,
  deemed: a.deemed.plus(b.deemed) as D,
});

function householdIncomeTax(rules: DestinationRules, incomes: readonly LocalIncome[], options: DestinationTaxOptions): D {
  const layers = rules.incomeTax.layers;
  const separate = sum(incomes.map((income) => unitIncomeTax(rules, layers, 1, income, options)));
  const joint = rules.incomeTax.coupleLayers;
  if (!joint || incomes.length < 2) return separate;
  const together = unitIncomeTax(rules, joint, 2, combine(incomes[0]!, incomes[1]!), options);
  return rules.coupleFiling === "mandatory" ? together : min(separate, together);
}

function contributions(rules: DestinationRules, wages: D): D {
  return sum(
    rules.socialContributions.items.map((item) => {
      const top = item.ceiling === null ? wages : min(wages, num(item.ceiling));
      return positive(top.minus(num(item.floor)) as D).times(num(item.rate)) as D;
    }),
  );
}

/** Yearly tax abroad for a household of one or two adults, in Australian dollars. */
export function destinationTax(
  rules: DestinationRules,
  people: readonly AbroadIncome[],
  options: DestinationTaxOptions,
): DestinationTaxResult {
  const rate = options.exchangeRate;
  const local = (amount: D): D => amount.times(rate) as D;
  const deemed = rules.deemedReturn;
  const exemptRegime = options.regime?.investment.foreignDividends?.kind === "exempt";

  const toLocal = (person: AbroadIncome, withAustralianIncome: boolean): LocalIncome => {
    const wages = local(person.wages);
    const useDeemed =
      deemed !== undefined && !exemptRegime && local(person.offshoreShares.cost).greaterThan(num(deemed.costThreshold));
    const drop = (amount: D, australian: D): D => (withAustralianIncome ? amount : positive(amount.minus(australian) as D));
    const dividends = useDeemed ? positive(person.dividends.minus(person.offshoreDividends) as D) : person.dividends;
    return {
      wages,
      contributions: contributions(rules, wages),
      dividends: local(drop(dividends, person.australianDividends)),
      interest: local(drop(person.interest, person.australianInterest)),
      rent: withAustralianIncome ? local(person.rent) : ZERO,
      gains: local(drop(person.gains, person.australianGains)),
      deemed: useDeemed ? (local(person.offshoreShares.value).times(num(deemed.rate)) as D) : ZERO,
    };
  };

  const incomes = people.map((person) => toLocal(person, true));
  const incomeTax = householdIncomeTax(rules, incomes, options);
  const socialContributions = sum(incomes.map((income) => income.contributions));

  let regimeCharge = ZERO;
  if (options.regime) {
    regimeCharge = num(options.regime.annualCharge).plus(
      num(options.regime.annualChargePerExtraFamilyMember).times(Math.max(0, people.length - 1)),
    ) as D;
  }

  let wealthTax = ZERO;
  if (rules.wealthTax.brackets.length > 0) {
    const taxable = positive(
      local(options.financialWealth).div(people.length).minus(num(rules.wealthTax.allowancePerPerson)) as D,
    );
    wealthTax = bracketTax(taxable, rules.wealthTax.brackets).times(people.length) as D;
  }

  let foreignTaxCredit = ZERO;
  const australianTax = local(sum(people.map((person) => person.australianTax)));
  if (rules.creditsForeignTax && australianTax.greaterThan(0)) {
    const without = householdIncomeTax(rules, people.map((person) => toLocal(person, false)), options);
    foreignTaxCredit = min(australianTax, positive(incomeTax.minus(without) as D));
  }

  const back = (amount: D): D => amount.div(rate) as D;
  return {
    incomeTax: back(incomeTax),
    socialContributions: back(socialContributions),
    regimeCharge: back(regimeCharge),
    wealthTax: back(wealthTax),
    foreignTaxCredit: back(foreignTaxCredit),
    total: back(
      incomeTax.plus(socialContributions).plus(regimeCharge).plus(wealthTax).minus(foreignTaxCredit) as D,
    ),
  };
}

/** false = the regime exists but its benefit is not built into the estimate. */
export function regimeChangesTax(regime: NewcomerRegime): boolean {
  return (
    regime.employmentFlatRate !== null ||
    regime.employmentExemptShare !== "0" ||
    regime.annualCharge !== "0" ||
    Object.values(regime.investment).some((treatment) => treatment !== null)
  );
}
