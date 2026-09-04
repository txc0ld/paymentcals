/**
 * Category hub copy shared by the HTML hub pages and their markdown twins,
 * so the two representations cannot drift. `blurb` is the one-line answer
 * to "what is on this page"; it opens the hub page and the markdown twin.
 */
export interface CategoryHub {
  path: string;
  title: string;
  blurb: string;
}

export const CATEGORY_HUBS: Record<string, CategoryHub> = {
  "pay-tax": {
    path: "/au/pay-tax",
    title: "Pay and tax calculators",
    blurb:
      "Income tax, take-home pay, gross-to-net and net-to-gross conversions, hourly and salary equivalents, PAYG withholding, HECS-HELP repayments and super contributions, each computed from ATO-sourced rule packs for the financial year you select.",
  },
  "property-mortgage": {
    path: "/au/property-mortgage",
    title: "Property and mortgage calculators",
    blurb:
      "Mortgage repayments, extra repayments, offset accounts, rate changes and refinancing on a reconciled repayment-by-repayment ledger, plus stamp duty, LVR, deposit and total buying-cost calculators from official state rate tables.",
  },
  "loans-debt": {
    path: "/au/loans-debt",
    title: "Loan and debt calculators",
    blurb:
      "Personal loan and car loan repayments with or without a balloon or residual, full amortisation and payment schedules, and credit card payoff timelines on minimum versus fixed payments.",
  },
  "savings-investing": {
    path: "/global/savings-investing",
    title: "Savings and investing calculators",
    blurb:
      "Compound interest growth with regular deposits and a savings goal calculator that solves the deposit needed to reach a target by a date, both from explicit inputs with the formula shown.",
  },
  business: {
    path: "/au/business",
    title: "Business calculators",
    blurb:
      "GST arithmetic (add, remove or split GST at the current rate, with registration thresholds shown) and a contractor day-rate calculator that converts a target income into a rate covering super, leave and overheads.",
  },
};

export function categoryHubByPath(path: string): CategoryHub | undefined {
  return Object.values(CATEGORY_HUBS).find((hub) => hub.path === path);
}
