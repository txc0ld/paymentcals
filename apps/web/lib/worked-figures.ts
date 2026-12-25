import { Dec, moneyFromDecimalString, moneyToDecimal, type DecimalValue, type Money } from "@paymentcalcs/calculation-core";
import {
  computeAuPay,
  progressiveTax,
  solveGrossForNet,
  stslRepayment,
  zAuPayInput,
  type AuPayInput,
  type AuPayOutput,
  type AuPayResolution,
} from "@paymentcalcs/engine-au-tax";
import { computeWithholding } from "@paymentcalcs/engine-au-withholding";
import { contractorRates } from "@paymentcalcs/engine-business";
import { computeRealIncome, superContributionSummary } from "@paymentcalcs/engine-compensation";
import { simulateCreditCard } from "@paymentcalcs/engine-debt";
import { amortisingPayment, buildLoanSchedule } from "@paymentcalcs/engine-loans";
import { compareRefinance, runLedger, type LedgerEvent, type LedgerInput } from "@paymentcalcs/engine-mortgage-ledger";
import { generalDuty } from "@paymentcalcs/engine-property";
import { requiredContribution, simulateSavings } from "@paymentcalcs/engine-savings";
import { resolveRulePack, type RulePackV1 } from "@paymentcalcs/rule-schema";
import {
  allAuRulePacks,
  auIntegrityManifest,
  type CpiRulePack,
  type GstRulePack,
  type PaygWithholdingRulePack,
  type StampDutyRulePack,
  type SuperThresholdsRulePack,
} from "@paymentcalcs/rules-au";
import { formatRatePct } from "./format-major";
import { FINANCIAL_YEARS } from "./pay-packs";

/**
 * Worked figures: small reference tables of real results for common inputs,
 * rendered into the static HTML and the markdown twin of each calculator so
 * the page answers "how much is it for X" before anything is typed.
 *
 * No figure here is written by hand. Every number is produced at build time by
 * the same engines the calculators run, over ACTIVE rule packs only. A pack
 * that is missing, in review or fails its integrity check removes the table
 * (fail closed); it never degrades to a stale or draft figure.
 */
export interface WorkedTable {
  /** Question-form heading, matching how people ask it. */
  heading: string;
  /** One sentence that answers the heading with a figure from the table. */
  answer: string;
  columns: string[];
  /** First cell of each row is its header. */
  rows: string[][];
  /** What the figures assume. */
  basis: string;
  /** Official documents behind the statutory values, when there are any. */
  sources: { authority: string; title: string; url: string }[];
}

const FY = FINANCIAL_YEARS[0];
const FY_DATE = `${FY.slice(0, 4)}-10-01`;
/** Schedules need a start date; results here do not depend on which one. */
const FIRST_PAYMENT = "2027-01-01";

const d = (value: string | number): DecimalValue => new Dec(value) as DecimalValue;
const aud = (value: string | number): Money => moneyFromDecimalString("AUD", d(value).toFixed(2), 2);
const amount = (money: Money): DecimalValue => moneyToDecimal(money) as DecimalValue;

/** Whole dollars, half up: "$77,480". */
export function wholeDollars(value: DecimalValue | string | number): string {
  const rounded = new Dec(value).toDecimalPlaces(0, Dec.ROUND_HALF_UP);
  return `${rounded.isNegative() && !rounded.isZero() ? "−" : ""}$${new Intl.NumberFormat("en-AU").format(BigInt(rounded.abs().toFixed(0)))}`;
}

function centsLabel(value: DecimalValue | string | number): string {
  const [major = "0", minor = "00"] = new Dec(value).toFixed(2, Dec.ROUND_HALF_UP).split(".");
  return `$${new Intl.NumberFormat("en-AU").format(BigInt(major))}.${minor}`;
}

function yearsMonths(months: number): string {
  const years = Math.floor(months / 12);
  const rest = months % 12;
  const parts = [
    ...(years > 0 ? [`${years} year${years === 1 ? "" : "s"}`] : []),
    ...(rest > 0 ? [`${rest} month${rest === 1 ? "" : "s"}`] : []),
  ];
  return parts.join(" ") || "0 months";
}

/* ------------------------------------------------------------ rule packs */

async function activePack(domain: string, subdivision?: string) {
  const outcome = await resolveRulePack(allAuRulePacks, auIntegrityManifest, {
    domain,
    jurisdiction: "AU",
    ...(subdivision ? { subdivision } : {}),
    valuationDate: FY_DATE,
    allowDraftRules: false,
  });
  return outcome.ok ? outcome : null;
}

function sourcesOf(...packs: RulePackV1[]): WorkedTable["sources"] {
  const seen = new Map<string, WorkedTable["sources"][number]>();
  for (const pack of packs) {
    const source = pack.sources[0];
    if (source && !seen.has(source.url)) {
      seen.set(source.url, { authority: source.authority, title: source.title, url: source.url });
    }
  }
  return [...seen.values()];
}

interface PayRules {
  resolution: AuPayResolution;
  packs: { incomeTax: RulePackV1; medicare: RulePackV1; superGuarantee: RulePackV1; stsl: RulePackV1 };
}

async function payRules(): Promise<PayRules | null> {
  const [incomeTax, medicare, superGuarantee, stsl] = await Promise.all([
    activePack("income-tax"),
    activePack("medicare"),
    activePack("super-guarantee"),
    activePack("stsl"),
  ]);
  if (!incomeTax || !medicare || !superGuarantee || !stsl) return null;
  return {
    resolution: {
      incomeTax: incomeTax as unknown as AuPayResolution["incomeTax"],
      medicare: medicare as unknown as AuPayResolution["medicare"],
      superGuarantee: superGuarantee as unknown as AuPayResolution["superGuarantee"],
      stsl: stsl as unknown as NonNullable<AuPayResolution["stsl"]>,
      payg: null,
    },
    packs: { incomeTax: incomeTax.pack, medicare: medicare.pack, superGuarantee: superGuarantee.pack, stsl: stsl.pack },
  };
}

type PayOverrides = {
  frequency?: AuPayInput["income"]["frequency"];
  hoursPerWeek?: string;
  packageIncludesSuper?: boolean;
};

/** Resident, tax-free threshold claimed, private hospital cover, no study loan. */
function payInput(income: number | string, overrides: PayOverrides = {}): AuPayInput {
  return zAuPayInput.parse({
    financialYear: FY,
    income: {
      amount: aud(income),
      frequency: overrides.frequency ?? "annually",
      ...(overrides.hoursPerWeek ? { ordinaryHoursPerWeek: overrides.hoursPerWeek } : {}),
    },
    package: {
      treatment: overrides.packageIncludesSuper ? "total_package_including_super" : "base_plus_super",
    },
    taxpayer: { residency: "resident", medicare: { hasPrivateHospitalCover: true } },
  });
}

const pay = (rules: PayRules, income: number | string, overrides?: PayOverrides): AuPayOutput =>
  computeAuPay(payInput(income, overrides), rules.resolution).output;

const incomeTaxAfterOffsets = (output: AuPayOutput): DecimalValue =>
  amount(output.liability.grossIncomeTax).minus(amount(output.liability.litoOffset)) as DecimalValue;

const RESIDENT_BASIS = `FY ${FY}, Australian resident claiming the tax-free threshold, no study loan, no deductions, and private hospital cover held (so no Medicare levy surcharge). Whole dollars.`;

/* ------------------------------------------------------------ pay and tax */

const SALARIES = [50_000, 60_000, 70_000, 80_000, 90_000, 100_000, 120_000, 150_000, 180_000, 200_000];
const HEADLINE_SALARY = 100_000;

async function paySummary(): Promise<WorkedTable[]> {
  const rules = await payRules();
  if (!rules) return [];
  const headline = pay(rules, HEADLINE_SALARY);
  return [
    {
      heading: `How much tax comes out of a salary in ${FY}?`,
      answer: `On a ${wholeDollars(HEADLINE_SALARY)} salary, income tax is ${wholeDollars(incomeTaxAfterOffsets(headline))} and the Medicare levy is ${wholeDollars(amount(headline.liability.medicareLevy))}, leaving ${wholeDollars(amount(headline.netAnnualCash))} in the hand. Employer super of ${wholeDollars(amount(headline.annualised.employerSuper))} is paid on top.`,
      columns: ["Salary before tax", "Income tax", "Medicare levy", "Take-home a year", "Employer super"],
      rows: SALARIES.map((salary) => {
        const output = pay(rules, salary);
        return [
          wholeDollars(salary),
          wholeDollars(incomeTaxAfterOffsets(output)),
          wholeDollars(amount(output.liability.medicareLevy)),
          wholeDollars(amount(output.netAnnualCash)),
          wholeDollars(amount(output.annualised.employerSuper)),
        ];
      }),
      basis: `${RESIDENT_BASIS} Income tax is after the low income tax offset.`,
      sources: sourcesOf(rules.packs.incomeTax, rules.packs.medicare, rules.packs.superGuarantee),
    },
  ];
}

async function takeHome(): Promise<WorkedTable[]> {
  const rules = await payRules();
  if (!rules) return [];
  const headline = amount(pay(rules, HEADLINE_SALARY).netAnnualCash);
  return [
    {
      heading: `What is the take-home pay on common salaries in ${FY}?`,
      answer: `A ${wholeDollars(HEADLINE_SALARY)} salary is ${wholeDollars(headline)} a year after tax: ${wholeDollars(headline.div(12))} a month, ${wholeDollars(headline.div(26))} a fortnight or ${wholeDollars(headline.div(52))} a week.`,
      columns: ["Salary", "A year", "A month", "A fortnight", "A week"],
      rows: SALARIES.map((salary) => {
        const net = amount(pay(rules, salary).netAnnualCash);
        return [salary, net, net.div(12), net.div(26), net.div(52)].map((value) => wholeDollars(value));
      }),
      basis: `${RESIDENT_BASIS} Annual take-home divided evenly across the year; tax withheld in a single pay follows the ATO schedule and can differ by a few dollars.`,
      sources: sourcesOf(rules.packs.incomeTax, rules.packs.medicare),
    },
  ];
}

async function grossToNet(): Promise<WorkedTable[]> {
  const rules = await payRules();
  if (!rules) return [];
  const weekly = [1000, 1250, 1500, 1750, 2000, 2500, 3000, 4000];
  const netWeek = (gross: number) => amount(pay(rules, gross, { frequency: "weekly" }).netAnnualCash).div(52) as DecimalValue;
  return [
    {
      heading: `What is a gross weekly wage after tax in ${FY}?`,
      answer: `${wholeDollars(1500)} a week gross is ${wholeDollars(netWeek(1500))} a week net over a full year, and ${wholeDollars(2000)} gross is ${wholeDollars(netWeek(2000))} net.`,
      columns: ["Gross a week", "Gross a year", "Net a week", "Net a year", "Kept after tax"],
      rows: weekly.map((gross) => {
        const net = netWeek(gross);
        return [
          wholeDollars(gross),
          wholeDollars(gross * 52),
          wholeDollars(net),
          wholeDollars(net.times(52)),
          formatRatePct(net.div(gross).toFixed(3)),
        ];
      }),
      basis: `${RESIDENT_BASIS} 52 paid weeks.`,
      sources: sourcesOf(rules.packs.incomeTax, rules.packs.medicare),
    },
  ];
}

async function netToGross(): Promise<WorkedTable[]> {
  const rules = await payRules();
  if (!rules) return [];
  const solve = (netAnnual: number) => {
    const result = solveGrossForNet(aud(netAnnual), payInput(0), rules.resolution);
    return result.status === "solved" && result.grossAnnual ? amount(result.grossAnnual) : null;
  };
  const targets = [50_000, 60_000, 70_000, 80_000, 100_000, 120_000, 150_000];
  const solved = targets.map((net) => ({ net, gross: solve(net) }));
  if (solved.some((row) => row.gross === null)) return [];
  const headline = solved.find((row) => row.net === 80_000)!;
  return [
    {
      heading: `What salary is needed for a target take-home pay in ${FY}?`,
      answer: `To take home ${wholeDollars(headline.net)} a year, the gross salary is ${wholeDollars(headline.gross!)} before super.`,
      columns: ["Take-home a year", "Take-home a fortnight", "Gross salary needed", "Tax and Medicare levy"],
      rows: solved.map(({ net, gross }) => [
        wholeDollars(net),
        wholeDollars(d(net).div(26)),
        wholeDollars(gross!),
        wholeDollars(gross!.minus(net)),
      ]),
      basis: `${RESIDENT_BASIS} Each gross figure is solved, then checked by running it forward.`,
      sources: sourcesOf(rules.packs.incomeTax, rules.packs.medicare),
    },
  ];
}

async function packageIncludingSuper(): Promise<WorkedTable[]> {
  const rules = await payRules();
  if (!rules) return [];
  const packages = [80_000, 100_000, 120_000, 150_000, 180_000, 200_000, 250_000];
  const at = (total: number) => pay(rules, total, { packageIncludesSuper: true });
  const headline = at(120_000);
  return [
    {
      heading: `What is the base salary in a ${wholeDollars(120_000)} package including super?`,
      answer: `A ${wholeDollars(120_000)} package including super is a ${wholeDollars(amount(headline.annualised.baseSalary))} base salary plus ${wholeDollars(amount(headline.annualised.employerSuper))} super, with ${wholeDollars(amount(headline.netAnnualCash))} in the hand after tax.`,
      columns: ["Package including super", "Base salary", "Employer super", "Take-home a year"],
      rows: packages.map((total) => {
        const output = at(total);
        return [
          wholeDollars(total),
          wholeDollars(amount(output.annualised.baseSalary)),
          wholeDollars(amount(output.annualised.employerSuper)),
          wholeDollars(amount(output.netAnnualCash)),
        ];
      }),
      basis: RESIDENT_BASIS,
      sources: sourcesOf(rules.packs.superGuarantee, rules.packs.incomeTax, rules.packs.medicare),
    },
  ];
}

const FULL_TIME_HOURS = 38;

async function hourlyToSalary(): Promise<WorkedTable[]> {
  const rules = await payRules();
  if (!rules) return [];
  const rates = [30, 35, 40, 45, 50, 60, 75, 100];
  const at = (rate: number) => pay(rules, rate, { frequency: "hourly", hoursPerWeek: String(FULL_TIME_HOURS) });
  const headline = at(40);
  return [
    {
      heading: `How much is ${wholeDollars(40)} an hour a year?`,
      answer: `${wholeDollars(40)} an hour for ${FULL_TIME_HOURS} hours a week is ${wholeDollars(amount(headline.annualised.baseSalary))} a year, or ${wholeDollars(amount(headline.netAnnualCash))} after tax.`,
      columns: ["Hourly rate", "A week", "A year", "After tax a year", "After tax a week"],
      rows: rates.map((rate) => {
        const output = at(rate);
        const net = amount(output.netAnnualCash);
        return [
          wholeDollars(rate),
          wholeDollars(rate * FULL_TIME_HOURS),
          wholeDollars(amount(output.annualised.baseSalary)),
          wholeDollars(net),
          wholeDollars(net.div(52)),
        ];
      }),
      basis: `${FULL_TIME_HOURS} hours a week for 52 paid weeks. ${RESIDENT_BASIS}`,
      sources: sourcesOf(rules.packs.incomeTax, rules.packs.medicare),
    },
  ];
}

async function salaryToHourly(): Promise<WorkedTable[]> {
  const rules = await payRules();
  if (!rules) return [];
  const hours = FULL_TIME_HOURS * 52;
  const net = (salary: number) => amount(pay(rules, salary).netAnnualCash).div(hours) as DecimalValue;
  return [
    {
      heading: `How much is a ${wholeDollars(HEADLINE_SALARY)} salary an hour?`,
      answer: `A ${wholeDollars(HEADLINE_SALARY)} salary is ${centsLabel(d(HEADLINE_SALARY).div(hours))} an hour before tax at ${FULL_TIME_HOURS} hours a week, or ${centsLabel(net(HEADLINE_SALARY))} after tax.`,
      columns: ["Salary", `At ${FULL_TIME_HOURS} hours`, "At 40 hours", `After tax, ${FULL_TIME_HOURS} hours`],
      rows: SALARIES.map((salary) => [
        wholeDollars(salary),
        centsLabel(d(salary).div(hours)),
        centsLabel(d(salary).div(40 * 52)),
        centsLabel(net(salary)),
      ]),
      basis: `Hours a week for 52 paid weeks. FY ${FY}, Australian resident claiming the tax-free threshold, no study loan, no deductions, private hospital cover held.`,
      sources: sourcesOf(rules.packs.incomeTax, rules.packs.medicare),
    },
  ];
}

async function withholding(): Promise<WorkedTable[]> {
  const payg = await activePack("payg-withholding");
  if (!payg) return [];
  const { rules } = payg.pack as PaygWithholdingRulePack;
  if (!rules.scales.scale1NoTaxFreeThreshold || !rules.scales.scale2TaxFreeThreshold || !rules.stslComponents.taxFreeThresholdOrForeign) {
    return [];
  }
  const withheld = (gross: number, scale: "scale1_no_tft" | "scale2_tft", stslEnabled = false) =>
    computeWithholding(rules, { periodEarnings: d(gross), cycle: "fortnightly", scale, stslEnabled }).periodTotal;
  const grosses = [1500, 2000, 2500, 3000, 3500, 4000, 5000, 6000];
  return [
    {
      heading: `How much tax is withheld from a fortnightly pay in ${FY}?`,
      answer: `On ${wholeDollars(3000)} a fortnight, an employer withholds ${wholeDollars(withheld(3000, "scale2_tft"))} when the tax-free threshold is claimed and ${wholeDollars(withheld(3000, "scale1_no_tft"))} when it is not.`,
      columns: ["Gross a fortnight", "Threshold claimed", "Threshold not claimed", "Claimed, with HECS or HELP"],
      rows: grosses.map((gross) => [
        wholeDollars(gross),
        wholeDollars(withheld(gross, "scale2_tft")),
        wholeDollars(withheld(gross, "scale1_no_tft")),
        wholeDollars(withheld(gross, "scale2_tft", true)),
      ]),
      basis: `ATO statement of formulas for FY ${FY}, resident employee, no other offsets or variations. The last column adds the study-loan component.`,
      sources: sourcesOf(payg.pack),
    },
  ];
}

async function helpRepayments(): Promise<WorkedTable[]> {
  const rules = await payRules();
  const stslRules = rules?.resolution.stsl?.pack.rules;
  if (!rules || !stslRules || stslRules.system !== "marginal") return [];
  const at = (income: number) => stslRepayment(d(income), stslRules);
  const incomes = [70_000, 75_000, 80_000, 90_000, 100_000, 120_000, 150_000, 180_000, 200_000];
  const sources = sourcesOf(rules.packs.stsl);
  return [
    {
      heading: `How much is the HECS or HELP repayment at each income in ${FY}?`,
      answer: `On ${wholeDollars(80_000)} of repayment income the compulsory repayment is ${wholeDollars(at(80_000))} for the year, about ${wholeDollars(at(80_000).div(26))} a fortnight. Nothing is due at or below ${wholeDollars(stslRules.threshold)}.`,
      columns: ["Repayment income", "Repayment a year", "About a fortnight", "Share of income"],
      rows: incomes.map((income) => [
        wholeDollars(income),
        wholeDollars(at(income)),
        wholeDollars(at(income).div(26)),
        formatRatePct(at(income).div(income).toFixed(4)),
      ]),
      basis: `FY ${FY}. Repayment income is taxable income plus reportable super, reportable fringe benefits, net investment losses and exempt foreign employment income. The repayment stops once the debt is cleared.`,
      sources,
    },
    {
      heading: `What are the HECS and HELP repayment thresholds for ${FY}?`,
      answer: `Repayments start above ${wholeDollars(stslRules.threshold)} and are charged only on the income over that line. Above ${wholeDollars(stslRules.highIncome.over)}, the repayment is ${formatRatePct(stslRules.highIncome.rateOfTotal)} of the whole income.`,
      columns: ["Repayment income", "Repayment"],
      rows: [
        [`Up to ${wholeDollars(stslRules.threshold)}`, "Nil"],
        ...stslRules.bands.map((band) => [
          band.upTo === null ? `Over ${wholeDollars(band.over)}` : `${wholeDollars(d(band.over).plus(1))} to ${wholeDollars(band.upTo)}`,
          `${band.baseAmount === "0" ? "" : `${wholeDollars(band.baseAmount)} plus `}${formatRatePct(band.rate)} of income over ${wholeDollars(band.over)}`,
        ]),
        [`Over ${wholeDollars(stslRules.highIncome.over)}`, `${formatRatePct(stslRules.highIncome.rateOfTotal)} of total repayment income`],
      ],
      basis: `FY ${FY} compulsory repayment schedule for study and training support loans.`,
      sources,
    },
  ];
}

async function incomeTax(): Promise<WorkedTable[]> {
  const rules = await payRules();
  const brackets = rules?.resolution.incomeTax.pack.rules.resident;
  if (!rules || !brackets) return [];
  const sources = sourcesOf(rules.packs.incomeTax);
  const taxAt = (income: string | number) => progressiveTax(d(income), brackets);
  const outputs = SALARIES.map((income) => ({ income, output: pay(rules, income) }));
  const headline = outputs.find((row) => row.income === HEADLINE_SALARY)!.output;
  return [
    {
      heading: `What are the Australian income tax brackets for ${FY}?`,
      answer: `Residents pay no tax up to ${wholeDollars(brackets[0]!.upTo!)}, then ${brackets.slice(1).map((bracket) => formatRatePct(bracket.rate)).join(", ")} as income rises. Each rate applies only to the income inside its bracket.`,
      columns: ["Taxable income", "Rate", "Tax at the start of the bracket"],
      rows: brackets.map((bracket) => [
        bracket.upTo === null
          ? `Over ${wholeDollars(bracket.over)}`
          : `${wholeDollars(bracket.over === "0" ? "0" : d(bracket.over).plus(1))} to ${wholeDollars(bracket.upTo)}`,
        formatRatePct(bracket.rate),
        wholeDollars(taxAt(bracket.over)),
      ]),
      basis: `Resident rates for FY ${FY}, before offsets and the Medicare levy.`,
      sources,
    },
    {
      heading: `How much income tax is paid on common incomes in ${FY}?`,
      answer: `Income tax on ${wholeDollars(HEADLINE_SALARY)} is ${wholeDollars(incomeTaxAfterOffsets(headline))}, or ${wholeDollars(amount(headline.liability.totalAnnualLiability))} with the Medicare levy.`,
      columns: ["Taxable income", "Income tax", "With Medicare levy", "Average rate", "Marginal rate"],
      rows: outputs.map(({ income, output }) => [
        wholeDollars(income),
        wholeDollars(incomeTaxAfterOffsets(output)),
        wholeDollars(amount(output.liability.totalAnnualLiability)),
        formatRatePct(d(output.liability.effectiveRateOnTaxable).toFixed(3)),
        formatRatePct(output.liability.marginalBracketRate),
      ]),
      basis: `${RESIDENT_BASIS} Income tax is after the low income tax offset; the average rate includes the Medicare levy and the marginal rate does not.`,
      sources: sourcesOf(rules.packs.incomeTax, rules.packs.medicare),
    },
  ];
}

const quarterLabel = (date: string): string =>
  new Date(`${date}T00:00:00Z`).toLocaleDateString("en-AU", { month: "long", year: "numeric", timeZone: "UTC" });

async function inflation(): Promise<WorkedTable[]> {
  const cpi = await activePack("cpi");
  if (!cpi) return [];
  const { rules } = cpi.pack as CpiRulePack;
  const latest = rules.quarters.at(-1)!;
  const rows = [1, 2, 3, 5, 10, 15, 20].flatMap((back) => {
    const date = `${Number(latest.date.slice(0, 4)) - back}${latest.date.slice(4)}`;
    if (!rules.quarters.some((quarter) => quarter.date === date)) return [];
    return [{ back, result: computeRealIncome(rules, "100000", date, latest.date) }];
  });
  const headline = rows.find((row) => row.back === 5);
  if (!headline) return [];
  return [
    {
      heading: "How much has inflation raised prices in Australia?",
      answer: `Prices rose ${formatRatePct(headline.result.cumulativeInflation)} between ${quarterLabel(headline.result.fromQuarter.date)} and ${quarterLabel(latest.date)}, so a ${wholeDollars(100_000)} salary from then needs to be ${wholeDollars(headline.result.neededSalary)} to buy the same.`,
      columns: ["Since", "Total inflation", `${wholeDollars(100_000)} then needs to be`, `${wholeDollars(100_000)} now buys, in dollars from then`],
      rows: rows.map(({ result }) => [
        quarterLabel(result.fromQuarter.date),
        formatRatePct(result.cumulativeInflation),
        wholeDollars(result.neededSalary),
        wholeDollars(result.effectiveValue),
      ]),
      basis: `All groups CPI, compared with the ${quarterLabel(latest.date)} quarter, the latest in this site's rule pack.`,
      sources: sourcesOf(cpi.pack),
    },
  ];
}

async function superContributions(): Promise<WorkedTable[]> {
  const [rules, thresholds] = await Promise.all([payRules(), activePack("super-thresholds")]);
  if (!rules || !thresholds) return [];
  const thresholdRules = (thresholds.pack as SuperThresholdsRulePack).rules;
  if (!thresholdRules.concessionalCaps.some((row) => row.financialYear === FY)) return [];
  const at = (salary: number) =>
    superContributionSummary(rules.resolution.superGuarantee.pack.rules, thresholdRules, FY, String(salary), "0");
  const salaries = [60_000, 80_000, 100_000, 120_000, 150_000, 200_000, 250_000];
  const headline = at(HEADLINE_SALARY);
  return [
    {
      heading: `How much can be salary sacrificed into super in ${FY}?`,
      answer: `The concessional cap is ${wholeDollars(headline.concessionalCap)}. On a ${wholeDollars(HEADLINE_SALARY)} salary, employer super of ${formatRatePct(headline.sgRate)} uses ${wholeDollars(headline.sgAmount)} of it, leaving ${wholeDollars(headline.capRemaining)} for salary sacrifice.`,
      columns: ["Salary", "Employer super", "Room left under the cap", "Room left a fortnight"],
      rows: salaries.map((salary) => {
        const summary = at(salary);
        return [
          wholeDollars(salary),
          wholeDollars(summary.sgAmount),
          wholeDollars(summary.capRemaining),
          wholeDollars(d(summary.capRemaining).div(26)),
        ];
      }),
      basis: `FY ${FY} super guarantee rate and concessional cap, no other concessional contributions. Unused cap carried forward from earlier years is not included.`,
      sources: sourcesOf(thresholds.pack, rules.packs.superGuarantee),
    },
  ];
}

/* --------------------------------------------------- property and mortgage */

/** Illustrative rates, chosen as round numbers. Not lender pricing. */
const MORTGAGE_RATES = ["0.06", "0.065", "0.07", "0.075"];
const LOANS = [400_000, 500_000, 600_000, 700_000, 800_000, 1_000_000];
const ILLUSTRATIVE = "The interest rate is an illustration, not a lender's offer.";

const monthlyRepayment = (principal: number, annualRate: string, years: number, balloon = d(0)): DecimalValue =>
  amortisingPayment(d(principal), d(annualRate).div(12) as DecimalValue, years * 12, balloon);

function mortgageRepayments(): WorkedTable[] {
  return [
    {
      heading: "What are the monthly repayments on common home loans?",
      answer: `A ${wholeDollars(600_000)} loan over 30 years costs ${wholeDollars(monthlyRepayment(600_000, "0.065", 30))} a month at 6.5%, and ${wholeDollars(monthlyRepayment(600_000, "0.07", 30))} a month at 7%.`,
      columns: ["Loan", ...MORTGAGE_RATES.map((rate) => `At ${formatRatePct(rate)}`)],
      rows: LOANS.map((loan) => [
        wholeDollars(loan),
        ...MORTGAGE_RATES.map((rate) => wholeDollars(monthlyRepayment(loan, rate, 30))),
      ]),
      basis: "Monthly principal and interest over 30 years, no fees. Interest rates are illustrations, not a lender's offer.",
      sources: [],
    },
  ];
}

const baseLedger = (overrides: Partial<LedgerInput> = {}): LedgerInput => ({
  openingPrincipal: "600000",
  annualRate: "0.065",
  termPeriods: 360,
  repaymentFrequency: "monthly",
  firstRepaymentDate: FIRST_PAYMENT,
  repaymentType: "principal_and_interest",
  repaymentResetPolicy: "keep_amount",
  ...overrides,
});

const LEDGER_BASIS = `${wholeDollars(600_000)} owing at 6.5% over 30 years, monthly principal and interest, no fees. ${ILLUSTRATIVE}`;

function mortgageBalance(): WorkedTable[] {
  const ledger = runLedger(baseLedger());
  const at = (year: number) => ledger.rows[year * 12 - 1]!.closingBalance;
  const interestTo = (year: number) =>
    ledger.rows.slice(0, year * 12).reduce((sum, row) => sum.plus(row.interest) as DecimalValue, d(0));
  return [
    {
      heading: "How much is still owed on a mortgage after 5, 10 or 20 years?",
      answer: `After 10 years of a 30-year ${wholeDollars(600_000)} loan at 6.5%, ${wholeDollars(at(10))} is still owed and ${wholeDollars(interestTo(10))} has gone in interest.`,
      columns: ["After", "Balance owing", "Principal repaid", "Interest paid so far"],
      rows: [1, 5, 10, 15, 20, 25, 30].map((year) => [
        `${year} year${year === 1 ? "" : "s"}`,
        wholeDollars(at(year)),
        wholeDollars(d(600_000).minus(at(year))),
        wholeDollars(interestTo(year)),
      ]),
      basis: `${LEDGER_BASIS} The rate is held for the whole term.`,
      sources: [],
    },
  ];
}

function ledgerSavings(
  heading: string,
  column: string,
  amounts: number[],
  headlineAmount: number,
  scenario: (value: number) => Partial<LedgerInput>,
  sentence: (value: string, interest: string, time: string) => string,
): WorkedTable[] {
  const baseline = runLedger(baseLedger());
  const rows = amounts.map((value) => {
    const run = runLedger(baseLedger(scenario(value)));
    return {
      value,
      interest: baseline.totalInterest.minus(run.totalInterest) as DecimalValue,
      months: baseline.periodsUsed - run.periodsUsed,
      term: run.periodsUsed,
    };
  });
  const headline = rows.find((row) => row.value === headlineAmount)!;
  return [
    {
      heading,
      answer: sentence(wholeDollars(headline.value), wholeDollars(headline.interest), yearsMonths(headline.months)),
      columns: [column, "Interest saved", "Time saved", "Loan paid off in"],
      rows: rows.map((row) => [wholeDollars(row.value), wholeDollars(row.interest), yearsMonths(row.months), yearsMonths(row.term)]),
      basis: `${LEDGER_BASIS} The rate is held for the whole term.`,
      sources: [],
    },
  ];
}

function rateChange(): WorkedTable[] {
  const from = "0.065";
  const steps = ["0.0025", "0.005", "0.01"];
  const extra = (loan: number, step: string) =>
    monthlyRepayment(loan, d(from).plus(d(step)).toString(), 30).minus(monthlyRepayment(loan, from, 30)) as DecimalValue;
  return [
    {
      heading: "How much does a rate rise add to a monthly mortgage repayment?",
      answer: `A 0.25 percentage point rise adds ${wholeDollars(extra(600_000, "0.0025"))} a month to a ${wholeDollars(600_000)} loan at 6.5% with 30 years to run.`,
      columns: ["Loan", "Repayment at 6.5%", "Up 0.25 points", "Up 0.50 points", "Up 1.00 point"],
      rows: LOANS.map((loan) => [
        wholeDollars(loan),
        wholeDollars(monthlyRepayment(loan, from, 30)),
        ...steps.map((step) => `+${wholeDollars(extra(loan, step))}`),
      ]),
      basis: `Monthly principal and interest with 30 years to run, repayment recalculated to the same end date. ${ILLUSTRATIVE}`,
      sources: [],
    },
  ];
}

function refinance(): WorkedTable[] {
  const loan = "500000";
  const switchingCost = "1500";
  const ledger = (annualRate: string) =>
    baseLedger({ openingPrincipal: loan, annualRate, termPeriods: 300 });
  const rows = ["0.0675", "0.065", "0.0625", "0.06"].map((rate) => {
    const result = compareRefinance(ledger("0.07"), ledger(rate), {
      upfrontCash: switchingCost,
      financedCosts: "0",
      cashback: "0",
    });
    const months = result.cumulativeDelta.findIndex((point) => point.date === result.breakEvenDate) + 1;
    return { rate, months, monthly: result.repaymentDifference, total: result.economicAdvantageAtHorizon };
  });
  if (rows.some((row) => row.months === 0)) return [];
  const headline = rows.find((row) => row.rate === "0.065")!;
  return [
    {
      heading: "How long does refinancing take to pay for itself?",
      answer: `Moving a ${wholeDollars(loan)} loan from 7% to 6.5% cuts the repayment by ${wholeDollars(headline.monthly)} a month, so ${wholeDollars(switchingCost)} of switching costs is recovered in ${yearsMonths(headline.months)}.`,
      columns: ["New rate, from 7%", "Repayment drops by", "Costs recovered in", "Ahead after 25 years"],
      rows: rows.map((row) => [formatRatePct(row.rate), `${wholeDollars(row.monthly)} a month`, yearsMonths(row.months), wholeDollars(row.total)]),
      basis: `${wholeDollars(loan)} with 25 years left on both loans, monthly repayments, ${wholeDollars(switchingCost)} of costs paid in cash, no cashback, rates held for the term. Rates and costs are illustrations, not a lender's offer.`,
      sources: [],
    },
  ];
}

const STATES = ["NSW", "VIC", "QLD", "WA", "SA", "TAS", "ACT", "NT"] as const;
const STATE_NAMES: Record<(typeof STATES)[number], string> = {
  NSW: "New South Wales",
  VIC: "Victoria",
  QLD: "Queensland",
  WA: "Western Australia",
  SA: "South Australia",
  TAS: "Tasmania",
  ACT: "ACT",
  NT: "Northern Territory",
};

async function dutyPacks() {
  const resolved = await Promise.all(
    STATES.map(async (state) => ({ state, pack: (await activePack("stamp-duty", state))?.pack as StampDutyRulePack | undefined })),
  );
  return resolved.flatMap(({ state, pack }) => (pack ? [{ state, pack }] : []));
}

const GENERAL_DUTY_BASIS =
  "General rate for an established home bought by an Australian buyer, before any first home, owner-occupier or pensioner concession and any foreign purchaser surcharge.";

async function stampDuty(): Promise<WorkedTable[]> {
  const packs = await dutyPacks();
  const nsw = packs.find((row) => row.state === "NSW");
  const vic = packs.find((row) => row.state === "VIC");
  if (!nsw || !vic) return [];
  const prices = [500_000, 650_000, 800_000, 1_000_000, 1_500_000];
  const duty = (pack: StampDutyRulePack, price: number) => generalDuty(d(price), pack.rules).duty;
  return [
    {
      heading: "How much is stamp duty in each state?",
      answer: `Stamp duty on an ${wholeDollars(800_000)} property is ${wholeDollars(duty(nsw.pack, 800_000))} in New South Wales and ${wholeDollars(duty(vic.pack, 800_000))} in Victoria at the general rate.`,
      columns: ["State or territory", ...prices.map((price) => wholeDollars(price))],
      rows: packs.map(({ state, pack }) => [STATE_NAMES[state], ...prices.map((price) => wholeDollars(duty(pack, price)))]),
      basis: GENERAL_DUTY_BASIS,
      sources: sourcesOf(...packs.map((row) => row.pack)),
    },
  ];
}

async function buyingCosts(): Promise<WorkedTable[]> {
  const packs = await dutyPacks();
  const price = 750_000;
  const deposit = price * 0.2;
  const rows = packs.map(({ state, pack }) => {
    const duty = generalDuty(d(price), pack.rules).duty;
    return { state, duty, cash: duty.plus(deposit) as DecimalValue };
  });
  const nsw = rows.find((row) => row.state === "NSW");
  if (!nsw) return [];
  return [
    {
      heading: `How much cash is needed to buy a ${wholeDollars(price)} home?`,
      answer: `In New South Wales, a 20% deposit of ${wholeDollars(deposit)} plus ${wholeDollars(nsw.duty)} of stamp duty comes to ${wholeDollars(nsw.cash)}, before conveyancing, inspections and lender fees.`,
      columns: ["State or territory", "20% deposit", "Stamp duty", "Deposit plus duty", "Duty as a share of price"],
      rows: rows.map((row) => [
        STATE_NAMES[row.state],
        wholeDollars(deposit),
        wholeDollars(row.duty),
        wholeDollars(row.cash),
        formatRatePct(row.duty.div(price).toFixed(4)),
      ]),
      basis: `${GENERAL_DUTY_BASIS} Other fees vary by provider and are entered in the calculator.`,
      sources: sourcesOf(...packs.map((row) => row.pack)),
    },
  ];
}

function deposit(): WorkedTable[] {
  const prices = [500_000, 600_000, 750_000, 900_000, 1_000_000, 1_250_000];
  const shares = ["0.05", "0.1", "0.15", "0.2"];
  return [
    {
      heading: "How much deposit is needed for a house?",
      answer: `A 20% deposit on a ${wholeDollars(750_000)} home is ${wholeDollars(d(750_000).times("0.2"))}, and a 5% deposit is ${wholeDollars(d(750_000).times("0.05"))}.`,
      columns: ["Purchase price", ...shares.map((share) => `${formatRatePct(share)} deposit`)],
      rows: prices.map((price) => [wholeDollars(price), ...shares.map((share) => wholeDollars(d(price).times(share)))]),
      basis: "Deposit only. Stamp duty, conveyancing and lender fees are extra.",
      sources: [],
    },
  ];
}

function lvr(): WorkedTable[] {
  const values = [500_000, 600_000, 750_000, 900_000, 1_000_000];
  const ratios = ["0.6", "0.7", "0.8", "0.9", "0.95"];
  return [
    {
      heading: "What loan size matches each LVR?",
      answer: `An 80% LVR on a ${wholeDollars(750_000)} property is a ${wholeDollars(d(750_000).times("0.8"))} loan, because LVR is the loan divided by the property value.`,
      columns: ["Property value", ...ratios.map((ratio) => `${formatRatePct(ratio)} LVR`)],
      rows: values.map((value) => [wholeDollars(value), ...ratios.map((ratio) => wholeDollars(d(value).times(ratio)))]),
      basis: "Loan amount at each loan-to-value ratio. A lender uses its own valuation, which can differ from the purchase price.",
      sources: [],
    },
  ];
}

function borrowingRange(): WorkedTable[] {
  const surpluses = [2000, 3000, 4000, 5000, 6000];
  const rates = ["0.055", "0.06", "0.065", "0.07"];
  const buffer = "0.03";
  const capacity = (surplus: number, rate: string) =>
    d(surplus).div(monthlyRepayment(1, d(rate).plus(d(buffer)).toString(), 30)) as DecimalValue;
  return [
    {
      heading: "What loan does a monthly surplus support?",
      answer: `A surplus of ${wholeDollars(4000)} a month supports a loan of about ${wholeDollars(capacity(4000, "0.065"))} at a 6.5% rate assessed with a 3 point buffer over 30 years.`,
      columns: ["Monthly surplus", ...rates.map((rate) => `Rate ${formatRatePct(rate)}`)],
      rows: surpluses.map((surplus) => [wholeDollars(surplus), ...rates.map((rate) => wholeDollars(capacity(surplus, rate)))]),
      basis: "Surplus is net income left after living expenses and existing debt repayments. Each loan is assessed at the rate shown plus 3 percentage points. A generic estimate, not an approval, offer or lender's assessment.",
      sources: [],
    },
  ];
}

/* ------------------------------------------- loans, savings and business */

function personalLoan(): WorkedTable[] {
  const loans = [5000, 10_000, 20_000, 30_000, 50_000];
  const terms = [3, 5, 7];
  const rate = "0.1";
  const run = (loan: number, years: number) =>
    buildLoanSchedule({
      principal: d(loan),
      annualRate: d(rate),
      termPeriods: years * 12,
      frequency: "monthly",
      firstPaymentDate: FIRST_PAYMENT,
      repaymentType: "principal_and_interest",
    });
  const headline = run(20_000, 5);
  return [
    {
      heading: "What are the repayments on a personal loan?",
      answer: `A ${wholeDollars(20_000)} personal loan at 10% over 5 years costs ${wholeDollars(headline.scheduledPayment)} a month and ${wholeDollars(headline.totalInterest)} in total interest.`,
      columns: ["Loan", ...terms.map((years) => `${years} years, a month`), "Interest over 5 years"],
      rows: loans.map((loan) => [
        wholeDollars(loan),
        ...terms.map((years) => wholeDollars(run(loan, years).scheduledPayment)),
        wholeDollars(run(loan, 5).totalInterest),
      ]),
      basis: `Fixed 10% a year, monthly repayments, no fees. ${ILLUSTRATIVE}`,
      sources: [],
    },
  ];
}

function carLoan(): WorkedTable[] {
  const loans = [20_000, 30_000, 40_000, 50_000, 60_000];
  const balloons = ["0", "0.2", "0.3", "0.4"];
  const repayment = (loan: number, share: string) =>
    monthlyRepayment(loan, "0.08", 5, d(loan).times(share) as DecimalValue);
  return [
    {
      heading: "What are car loan repayments with and without a balloon?",
      answer: `A ${wholeDollars(40_000)} car loan at 8% over 5 years is ${wholeDollars(repayment(40_000, "0"))} a month, or ${wholeDollars(repayment(40_000, "0.3"))} a month with a 30% balloon of ${wholeDollars(12_000)} due at the end.`,
      columns: ["Loan", "No balloon", ...balloons.slice(1).map((share) => `${formatRatePct(share)} balloon`)],
      rows: loans.map((loan) => [wholeDollars(loan), ...balloons.map((share) => wholeDollars(repayment(loan, share)))]),
      basis: `Monthly repayments at 8% a year over 5 years, no fees. The balloon is a share of the amount borrowed and is still owed after the last repayment. ${ILLUSTRATIVE}`,
      sources: [],
    },
  ];
}

function creditCard(): WorkedTable[] {
  const run = (balance: number, fixedPayment?: number) =>
    simulateCreditCard({
      balance: String(balance),
      annualPurchaseRate: "0.2099",
      minimumPercent: "0.02",
      minimumFloor: "25",
      firstCycleDate: FIRST_PAYMENT,
      ...(fixedPayment ? { strategy: "fixed_payment" as const, fixedPayment: String(fixedPayment) } : { strategy: "minimum_only" as const }),
    });
  const balances = [2000, 3000, 5000, 10_000].map((balance) => ({
    balance,
    minimum: run(balance),
    fixed: run(balance, balance * 0.05),
  }));
  if (balances.some((row) => row.minimum.monthsToPayoff === null || row.fixed.monthsToPayoff === null)) return [];
  const headline = balances.find((row) => row.balance === 5000)!;
  return [
    {
      heading: "How long does a credit card take to pay off?",
      answer: `Clearing ${wholeDollars(5000)} at 20.99% takes ${yearsMonths(headline.minimum.monthsToPayoff!)} on minimum payments, but ${yearsMonths(headline.fixed.monthsToPayoff!)} at a fixed ${wholeDollars(250)} a month.`,
      columns: ["Balance", "Minimum only", "Interest", "Fixed payment", "Time to clear", "Interest on fixed"],
      rows: balances.map(({ balance, minimum, fixed }) => [
        wholeDollars(balance),
        yearsMonths(minimum.monthsToPayoff!),
        wholeDollars(minimum.totalInterest),
        `${wholeDollars(balance * 0.05)} a month`,
        yearsMonths(fixed.monthsToPayoff!),
        wholeDollars(fixed.totalInterest),
      ]),
      basis: "20.99% a year, a minimum payment of 2% of the balance or $25 if higher, and no new spending or fees. Card rates and minimum rules differ between issuers.",
      sources: [],
    },
  ];
}

function compoundInterest(): WorkedTable[] {
  const run = (openingBalance: number, contribution: number, years: number) =>
    simulateSavings({
      openingBalance: String(openingBalance),
      contribution: String(contribution),
      annualRate: "0.05",
      years,
      compounding: "monthly",
      timing: "end",
    });
  const headline = run(10_000, 0, 10);
  return [
    {
      heading: "How much do savings grow with compound interest?",
      answer: `${wholeDollars(10_000)} at 5% compounding monthly grows to ${wholeDollars(headline.futureValue)} in 10 years. Adding ${wholeDollars(500)} a month takes it to ${wholeDollars(run(10_000, 500, 10).futureValue)}.`,
      columns: ["After", `${wholeDollars(10_000)}, nothing added`, `Plus ${wholeDollars(200)} a month`, `Plus ${wholeDollars(500)} a month`, `Plus ${wholeDollars(1000)} a month`],
      rows: [1, 3, 5, 10, 20, 30].map((years) => [
        `${years} year${years === 1 ? "" : "s"}`,
        ...[0, 200, 500, 1000].map((contribution) => wholeDollars(run(10_000, contribution, years).futureValue)),
      ]),
      basis: "5% a year compounding monthly, deposits at the end of each month, before tax and fees. The rate is an illustration, not a forecast.",
      sources: [],
    },
  ];
}

function savingsGoal(): WorkedTable[] {
  const monthly = (target: number, years: number) =>
    requiredContribution(String(target), {
      openingBalance: "0",
      annualRate: "0.045",
      years,
      compounding: "monthly",
      timing: "end",
    });
  const targets = [10_000, 20_000, 50_000, 100_000, 150_000];
  const terms = [1, 2, 3, 5, 10];
  const up = (value: DecimalValue) => wholeDollars(value.toDecimalPlaces(0, Dec.ROUND_CEIL));
  return [
    {
      heading: "How much needs to be saved each month to reach a goal?",
      answer: `Saving ${wholeDollars(50_000)} in 3 years takes ${up(monthly(50_000, 3))} a month at 4.5% interest, starting from nothing.`,
      columns: ["Goal", ...terms.map((years) => `In ${years} year${years === 1 ? "" : "s"}`)],
      rows: targets.map((target) => [wholeDollars(target), ...terms.map((years) => up(monthly(target, years)))]),
      basis: "Monthly deposits at the end of each month from a zero balance, 4.5% a year compounding monthly, before tax, rounded up to the next dollar. The rate is an illustration, not a forecast.",
      sources: [],
    },
  ];
}

async function gst(): Promise<WorkedTable[]> {
  const pack = await activePack("gst");
  const rate = (pack?.pack as GstRulePack | undefined)?.rules.standardRate;
  if (!pack || !rate) return [];
  const amounts = [50, 100, 250, 500, 1000, 5000, 10_000];
  const add = (value: number) => d(value).times(d(rate)) as DecimalValue;
  const within = (value: number) => d(value).minus(d(value).div(d(rate).plus(1))) as DecimalValue;
  return [
    {
      heading: "How much is GST on common amounts?",
      answer: `GST of ${formatRatePct(rate)} on ${wholeDollars(100)} is ${centsLabel(add(100))}, for a total of ${centsLabel(add(100).plus(100))}. A total of ${wholeDollars(100)} that already includes GST contains ${centsLabel(within(100))} of it.`,
      columns: ["Amount", "GST to add", "Total with GST", "GST inside, if already included", "Price before GST, if included"],
      rows: amounts.map((value) => [
        wholeDollars(value),
        centsLabel(add(value)),
        centsLabel(add(value).plus(value)),
        centsLabel(within(value)),
        centsLabel(d(value).minus(within(value))),
      ]),
      basis: `Standard GST rate of ${formatRatePct(rate)}, rounded to the nearest cent.`,
      sources: sourcesOf(pack.pack),
    },
  ];
}

async function contractor(): Promise<WorkedTable[]> {
  const [superGuarantee, gstPack] = await Promise.all([activePack("super-guarantee"), activePack("gst")]);
  const superRate = (superGuarantee?.pack as AuPayResolution["superGuarantee"]["pack"] | undefined)?.rules.rate;
  const gstRate = (gstPack?.pack as GstRulePack | undefined)?.rules.standardRate;
  if (!superGuarantee || !gstPack || !superRate || !gstRate) return [];
  // Capacity and cost inputs match the calculator's own starting values.
  const at = (salary: number) =>
    contractorRates({
      targetIncome: String(salary),
      superReplacementRate: superRate,
      annualLeaveDays: 20,
      personalLeaveDays: 10,
      publicHolidays: 11,
      nonBillableDays: 20,
      utilisation: "0.85",
      hoursPerBillableDay: "7.6",
      overheadsAnnual: "15000",
      profitMargin: "0.1",
      gstRate,
    });
  const headline = at(120_000);
  return [
    {
      heading: "What contractor day rate matches a salary?",
      answer: `Matching a ${wholeDollars(120_000)} salary takes a day rate of about ${wholeDollars(headline.targetDayRate)} plus GST, or ${wholeDollars(headline.targetHourlyRate)} an hour, over ${headline.billableDays.toFixed(0)} billable days a year.`,
      columns: ["Equivalent salary", "Break-even day rate", "Day rate with margin", "Hourly rate", "Day rate with GST"],
      rows: [80_000, 100_000, 120_000, 150_000, 180_000, 200_000, 250_000].map((salary) => {
        const rates = at(salary);
        return [
          wholeDollars(salary),
          wholeDollars(rates.breakEvenDayRate),
          wholeDollars(rates.targetDayRate),
          wholeDollars(rates.targetHourlyRate),
          wholeDollars(rates.dayRateIncludingGst!),
        ];
      }),
      basis: `Replaces ${formatRatePct(superRate)} super, 20 days of annual leave, 10 of personal leave and 11 public holidays, with 20 non-billable days, 85% utilisation, ${wholeDollars(15_000)} of yearly overheads, a 10% margin and 7.6 hours a day. Every one of these can be changed in the calculator.`,
      sources: sourcesOf(superGuarantee.pack, gstPack.pack),
    },
  ];
}

/* ---------------------------------------------------------------- registry */

const recurring = (type: "extra_recurring", value: number): LedgerEvent => ({
  type,
  startDate: FIRST_PAYMENT,
  amount: String(value),
});

const BUILDERS: Record<string, () => WorkedTable[] | Promise<WorkedTable[]>> = {
  "AU-PAY-001": paySummary,
  "AU-PAY-002": takeHome,
  "AU-PAY-003": grossToNet,
  "AU-PAY-004": netToGross,
  "AU-PAY-005": packageIncludingSuper,
  "AU-PAY-006": hourlyToSalary,
  "AU-PAY-007": salaryToHourly,
  "AU-PAY-011": withholding,
  "AU-PAY-013": helpRepayments,
  "AU-PAY-014": incomeTax,
  "AU-PAY-015": inflation,
  "AU-PAY-016": superContributions,
  "AU-HOME-001": mortgageRepayments,
  "AU-HOME-002": mortgageBalance,
  "AU-HOME-004": () =>
    ledgerSavings(
      "How much do extra repayments save on a mortgage?",
      "Extra a month",
      [100, 200, 300, 500, 1000],
      500,
      (value) => ({ events: [recurring("extra_recurring", value)] }),
      (value, interest, time) =>
        `Paying ${value} extra a month on a ${wholeDollars(600_000)} loan at 6.5% saves ${interest} of interest and ${time}.`,
    ),
  "AU-HOME-006": () =>
    ledgerSavings(
      "How much does an offset account save?",
      "Kept in offset",
      [10_000, 20_000, 50_000, 100_000, 150_000],
      50_000,
      (value) => ({ offsetOpeningBalance: String(value) }),
      (value, interest, time) =>
        `Keeping ${value} in a full offset account against a ${wholeDollars(600_000)} loan at 6.5% saves ${interest} of interest and ${time}, if repayments stay the same.`,
    ),
  "AU-HOME-007": rateChange,
  "AU-HOME-012": refinance,
  "AU-HOME-017": stampDuty,
  "AU-HOME-018": buyingCosts,
  "AU-HOME-019": deposit,
  "AU-HOME-020": lvr,
  "AU-HOME-022": borrowingRange,
  "AU-DEBT-001": personalLoan,
  "AU-DEBT-003": carLoan,
  "AU-DEBT-012": creditCard,
  "GL-SAVE-002": compoundInterest,
  "GL-SAVE-003": savingsGoal,
  "AU-BIZ-001": gst,
  "AU-BIZ-006": contractor,
};

export const WORKED_FIGURE_IDS: readonly string[] = Object.keys(BUILDERS);

/** Tables for a calculator page, or [] when its rules cannot be verified. */
export async function workedFigures(id: string): Promise<WorkedTable[]> {
  return (await BUILDERS[id]?.()) ?? [];
}
