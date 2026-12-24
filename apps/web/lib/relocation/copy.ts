import type { Criterion, ModelFlag, ProfileId, StrategyId } from "@paymentcalcs/engine-relocation";
import type { ComponentId, SResult, SensitivityId } from "./protocol";

/** Words for the leaving-Australia calculator. */

export const PROFILE_COPY: Record<ProfileId, { name: string; summary: string }> = {
  professional: { name: "Two incomes", summary: "$270,000 of pay, a home and modest shares" },
  investor: { name: "Investor", summary: "One income, a home, a rental and $4.5m of shares" },
  "family-office": { name: "Family office", summary: "Large holdings, a company and a family trust" },
};

export const STRATEGY_COPY: Record<StrategyId | "custom", { name: string; summary: string }> = {
  clean: {
    name: "Clean break",
    summary: "Sell the shares, home and investment property before leaving. Australian tax on them ends there.",
  },
  "return-defer": {
    name: "Return, tax later",
    summary: "Keep everything, choose to put off tax on the shares, let the home and come back to sell.",
  },
  "return-pay": {
    name: "Return, tax now",
    summary: "Keep everything, pay tax on the shares when leaving, let the home and come back to sell.",
  },
  "sell-abroad": {
    name: "Sell from abroad",
    summary: "Keep everything when leaving, then sell the lot at the end while still living overseas.",
  },
  custom: { name: "Custom", summary: "Your own mix of choices, set under Leaving plan." },
};

export const COMPONENT_COPY: Record<ComponentId, { name: string; help: string }> = {
  exitTax: { name: "Tax on leaving", help: "Extra Australian tax in the year you leave" },
  propertySellingCosts: { name: "Property selling costs", help: "Agent and legal costs on property sold before leaving" },
  setupCosts: { name: "Moving and visa costs", help: "Route fees plus your relocation budget" },
  yearlyTax: { name: "Yearly tax", help: "Tax you would pay in Australia less all tax after moving" },
  workIncome: { name: "Pay", help: "Pay abroad less pay in Australia, before tax" },
  investmentIncome: { name: "Investment income", help: "Dividends, interest and rent, before tax" },
  livingCosts: { name: "Living costs", help: "Housing, spending and school costs" },
  lockedCapital: { name: "Cost of locked capital", help: "What visa capital could have earned elsewhere" },
  assetGrowth: { name: "Asset growth", help: "Growth after inflation in what each household still owns" },
  closingTax: { name: "Tax when everything is sold", help: "Tax on the final sales, staying less leaving" },
  closingSellingCosts: { name: "Final selling costs", help: "Property selling costs at the end, staying less leaving" },
};
export const COMPONENT_ORDER = Object.keys(COMPONENT_COPY) as ComponentId[];

export const ITEM_NAMES: Record<SResult["exitItems"][number]["id"], string> = {
  australianShares: "Australian shares",
  internationalShares: "International shares",
  company: "Private company",
  trust: "Family trust",
  home: "Family home",
  investmentProperty: "Investment property",
};

export const TREATMENTS: Record<SResult["exitItems"][number]["treatment"], string> = {
  sold: "Sold before leaving",
  "deemed-sale": "Treated as sold on the day you leave",
  deferred: "Tax put off until sale",
  kept: "Kept; stays in the Australian tax net",
  "exempt-sale": "Sold before leaving, with the full home exemption",
  "rented-out": "Kept and let",
  "trust-moved": "Trust leaves Australia; assets treated as sold",
  "temporary-resident": "Outside the exit tax for a temporary resident",
};

export const SENSITIVITY_COPY: Record<SensitivityId, { name: string; help: string }> = {
  base: { name: "Your settings", help: "The result above" },
  "no-living": { name: "Living costs switched the other way", help: "Leaves housing, spending and school costs out, or adds them if you left them out" },
  "half-pay": { name: "Half the pay abroad", help: "Pay in Australia stays the same" },
  "no-pay": { name: "No pay abroad", help: "Pay in Australia stays the same" },
  retired: { name: "No pay in either place", help: "Living from savings on both sides" },
  "share-low": { name: "Shares grow 2 points slower", help: "Both share portfolios" },
  "share-high": { name: "Shares grow 2 points faster", help: "Both share portfolios" },
  "dear-aud": { name: "Australian dollar 15% weaker", help: "Raises rent and fees set in other currencies. Your pay abroad stays as entered." },
  unsettled: { name: "Final sales switched the other way", help: "Values assets with no tax at the end, or taxes them if you switched that off" },
};

export const CRITERION_COPY: Record<Criterion, { name: string; help: string }> = {
  money: { name: "Money", help: "Difference in net wealth at the end" },
  tax: { name: "Yearly tax", help: "Tax saved in the first year" },
  schools: { name: "School results", help: "Average of the 2025 OECD PISA scores" },
  ease: { name: "Getting in", help: "Residency score from section 11" },
  treaty: { name: "Tax treaty", help: "In force with Australia, or not" },
  living: { name: "Living costs", help: "Prices and rent against Sydney" },
};

export const WEIGHT_PRESET_NAMES = {
  balanced: "Balanced",
  money: "Money first",
  family: "Schools first",
  simple: "Easy to do",
} as const;

export const DUAL_COPY: Record<string, string> = {
  allowed: "Dual citizenship allowed",
  renounce: "Other citizenships given up",
  restricted: "Dual citizenship restricted",
  unknown: "Not confirmed",
};

export const TREATY_COPY: Record<string, string> = {
  in_force: "In force",
  signed_not_in_force: "Signed, not in force",
  none: "None",
};

/** Notes that depend on the entries. */
export function flagText(flag: ModelFlag, place: string, homeTaxAtRisk: string | null): { title: string; body: string } {
  switch (flag) {
    case "living-costs-missing":
      return {
        title: "Living costs are missing",
        body: `No open source publishes a rent or price level for ${place}. Sydney's figures stand in for them, so the real cost is likely to be higher. Enter your own rent to fix this.`,
      };
    case "school-fee-missing":
      return { title: "No published school fee", body: `No school fee could be sourced for ${place}, so the fee you pay in Australia is used. Enter your own if you have it.` };
    case "no-local-work":
      return { title: "This route doesn't allow local work", body: "Pay abroad is counted as zero on this route. Pick another route to include it." };
    case "capital-exceeds-assets":
      return { title: "The route needs more capital than you have", body: "The minimum capital for this route is above your cash and shares after leaving." };
    case "borrowed-to-fund-move":
      return { title: "Cash runs short on departure", body: "Exit tax and moving costs are more than your cash. The gap is treated as borrowed at your cash interest rate." };
    case "borrowed-during-stay":
      return { title: "Spending is higher than income abroad", body: "Cash runs out during the period. The gap is treated as borrowed at your cash interest rate." };
    case "income-below-route-minimum":
      return { title: "Pay is below the route's minimum", body: "This route publishes a minimum income above the pay you entered for abroad." };
    case "home-kept-over-reform":
      return {
        title: "The home exemption is uncertain if you're abroad on 30 June 2027",
        body: `The 2026 capital gains law tests each home on 30 June 2027. Someone who is a foreign resident that day may lose the exemption for growth up to then, even if they come back to sell. On your figures that would add about ${homeTaxAtRisk ?? "an unknown amount"} of tax. It is not in the result.`,
      };
    case "home-over-six-years":
      return { title: "The home is let for more than six years", body: "The absence rule covers six years. The share of the gain after that is taxed." };
    case "home-sold-abroad":
      return { title: "Selling the home while living abroad loses the exemption", body: "A foreign resident generally pays tax on the whole gain since purchase, except after certain life events within six years of leaving." };
    case "deferral-all-or-nothing":
      return {
        title: "Putting off the tax covers every asset or none",
        body: "The choice applies to all assets caught on departure, and Australia keeps taxing them until you sell or return. How it treats growth before July 2027 is not settled. This estimate assumes that growth is deferred too.",
      };
    case "deferred-years-treaty":
      return { title: "The tax treaty limits Australia's claim", body: `The treaty with ${place} limits Australian tax on shares you deferred and then sell while living there. The estimate follows it.` };
    case "company-worth-checking":
      return { title: "Your company may change tax status", body: "Running an Australian company from overseas can make it taxable in two countries, and loans from it can be treated as dividends. Neither is in the estimate." };
    case "us-fund-rules":
      return { title: "Australian funds are taxed more heavily in the US", body: "Australian managed funds, ETFs and listed investment companies usually fall under US passive foreign investment company rules. That extra tax is not in the estimate." };
    case "trading-abroad":
      return { title: "Frequent trading may be taxed differently abroad", body: `Trading profits are taxed here as ordinary income in Australia, but as share gains in ${place}. Local rules for traders can be stricter.` };
    case "exit-tax-abroad":
      return { title: `${place} has its own exit tax`, body: "It can apply when you leave again. It is not in the estimate; section 4 has the details." };
    case "land-tax-surcharge":
      return { title: "The foreign owner surcharge applies", body: "Owners who aren't Australian citizens can lose their exemption from the 5% New South Wales surcharge while living abroad. It is included." };
    case "australian-property-abroad-tax":
      return { title: `${place} may also tax the property sale`, body: "Countries that tax worldwide gains can tax Australian property too, usually with a credit for Australian tax. It is not in the estimate." };
    case "trust-reporting":
      return { title: "Family trusts need separate advice", body: "Trust distributions are taxed at foreign resident rates after you leave, and many countries tax or look through foreign trusts. The estimate treats them abroad as foreign dividends." };
  }
}

export interface RulePanel {
  title: string;
  lead: string;
  points: string[];
  here: string;
  sourceIds: string[];
}

/** Section 3: how Australia treats someone who leaves. */
export const AUSTRALIAN_RULES: RulePanel[] = [
  {
    title: "When Australian tax residency ends",
    lead: "Facts decide it. There is no form that ends it, and no fixed day count.",
    points: [
      "The Tax Office looks at where you live, your permanent home, family, work and how settled life overseas is.",
      "A kept home, family who stay behind or a short contract can each keep you a resident.",
      "Simpler day-count tests have been proposed for years and are not law.",
    ],
    here: "Residency ends on the last day of the month you choose.",
    sourceIds: ["au-tr-2023-1", "ato-becoming-foreign-resident"],
  },
  {
    title: "The deemed sale on departure (CGT event I1)",
    lead: "On the day residency ends, you're treated as selling most assets at market value.",
    points: [
      "It covers shares, funds, crypto and most private company shares.",
      "Australian real estate and business assets of an Australian branch stay outside it, because Australia can still tax them later.",
      "You can choose to disregard it. That covers every asset or none, and keeps them taxable in Australia until you sell or return.",
    ],
    here: "Shares and company shares are taxed on departure unless you choose to put the tax off. The gain is added to your income for the part of the year before you leave.",
    sourceIds: ["au-s104-160", "au-s104-165", "ato-changing-residency"],
  },
  {
    title: "Capital gains before and after 1 July 2027",
    lead: "The 50% discount ends for growth after 30 June 2027.",
    points: [
      "Growth up to 30 June 2027 keeps the discount if you held the asset for 12 months.",
      "Later growth is measured from a cost base that rises with prices, and faces a 30% minimum tax.",
      "Time as a foreign resident cuts both the discount and the inflation adjustment.",
      "Losses come off older gains first.",
    ],
    here: "Each asset is split using your 30 June 2027 value, or an estimate from your growth rate. The published calculation method for property is built and tested against the official examples, but not used in the result.",
    sourceIds: ["au-act-49-2026", "au-act-112-2026", "au-cgt-apportioning-2026", "ato-cgt-reform"],
  },
  {
    title: "The family home",
    lead: "Selling while you're still a resident keeps the full exemption.",
    points: [
      "A foreign resident who sells generally gets no exemption at all, including for the years they lived there.",
      "If you let the home and return before selling, up to six years of absence can stay exempt.",
      "The 2026 law may remove the exemption for growth to 30 June 2027 if you're abroad on that date.",
    ],
    here: "A sale before leaving is tax free. A home let for longer than six years is taxed on the share of growth beyond the sixth year.",
    sourceIds: ["ato-main-residence-foreign", "au-s118-145", "au-act-112-2026"],
  },
  {
    title: "Tax held back when property is sold from abroad",
    lead: "The buyer holds back 15% of the price and sends it to the Tax Office.",
    points: [
      "It applies to every price for contracts signed since 1 January 2025.",
      "Residents avoid it with a clearance certificate.",
      "It counts towards your final tax bill, so it affects timing and not the total.",
    ],
    here: "Shown for any property sold while you're abroad. It is not added to the cost.",
    sourceIds: ["ato-cgt-withholding"],
  },
  {
    title: "Australian income after you leave",
    lead: "Some of it is taxed at source, and rent needs a tax return.",
    points: [
      "Franked dividends have no further Australian tax, and the franking credit isn't refunded.",
      "Unfranked dividends lose 30%, or less under most treaties. Interest loses 10%.",
      "Rent is taxed at 30% from the first dollar, 37% above $135,000 and 45% above $190,000. The Medicare levy stops.",
    ],
    here: "All of these are charged each year on whatever you keep in Australia.",
    sourceIds: ["ato-nonresident-income", "ato-foreign-resident-rates-2026"],
  },
  {
    title: "Land tax on property you keep",
    lead: "A home that you let loses its land tax exemption.",
    points: [
      "In New South Wales the 2027 threshold is $1,075,000 of land value, then $100 plus 1.6%. The premium rate of 2% starts at $6,571,000.",
      "Foreign owners pay a further 5% a year. Australian citizens abroad aren't caught.",
    ],
    here: "New South Wales rates only, with fixed thresholds. Switch it off for another state.",
    sourceIds: ["nsw-land-tax-2027", "nsw-lt082"],
  },
  {
    title: "Family trusts",
    lead: "A trust can leave Australia too, with its own deemed sale.",
    points: [
      "If the trustee and control move overseas, the trust's assets are treated as sold. A trust can't put that tax off.",
      "Distributions to you abroad are taxed at foreign resident rates.",
      "From July 2028 income of many family trusts faces a 30% minimum tax.",
    ],
    here: "The minimum tax applies to the staying household from July 2028. Moving the trust taxes its gains in your hands when you leave.",
    sourceIds: ["ato-trust-minimum-tax", "au-act-112-2026"],
  },
  {
    title: "Private companies",
    lead: "Your shares are caught on departure even though nothing is sold.",
    points: [
      "Market value sets the tax, so a valuation is usually needed.",
      "The company stays an Australian resident, and can become resident elsewhere if you run it from there.",
      "Loans from the company can still be treated as dividends.",
    ],
    here: "The company grows at your Australian share rate and keeps paying the dividends you enter, fully franked.",
    sourceIds: ["au-s104-160"],
  },
  {
    title: "Super and self-managed funds",
    lead: "Super stays in Australia until you meet the normal release rules.",
    points: [
      "Leaving doesn't trigger tax on super and doesn't let citizens or permanent residents withdraw it.",
      "A self-managed fund needs its control to stay in Australia. Absences of up to two years are allowed. Losing Australian fund status can mean 45% tax on its assets.",
      "From July 2026 extra tax applies to earnings on balances above $3 million, wherever you live.",
    ],
    here: "Explained only. This calculator doesn't work out super amounts.",
    sourceIds: ["ato-division-296"],
  },
  {
    title: "Coming back to Australia",
    lead: "Most assets you bring back start again at market value.",
    points: [
      "Growth while you were overseas isn't taxed by Australia on assets you didn't defer.",
      "Assets you deferred keep their original cost.",
      "The country you leave may charge its own exit tax.",
    ],
    here: "If you return, shares that weren't deferred carry no tax at the end. If you stay away, the destination's tax on share gains applies.",
    sourceIds: ["ato-changing-residency"],
  },
  {
    title: "The tax return for the year you leave",
    lead: "You lodge once for the whole year, as a part-year resident.",
    points: [
      "The tax-free threshold is $13,464 plus $4,736 spread over the months you were a resident, counting the month you leave.",
      "The Medicare levy covers only the resident part of the year.",
      "Tell your bank and share registries, so the right tax is held back.",
    ],
    here: "Both adjustments are in the tax on leaving.",
    sourceIds: ["ato-becoming-foreign-resident", "au-rates-act"],
  },
];

export interface LawRow {
  measure: string;
  status: "In force" | "Enacted, starts later" | "Proposed" | "Unsettled";
  effect: string;
  here: string;
  sourceIds: string[];
}

export const LAW_CHANGES: LawRow[] = [
  {
    measure: "50% capital gains discount ends for later growth",
    status: "Enacted, starts later",
    effect: "Growth from 1 July 2027 is indexed for inflation and faces a 30% minimum tax.",
    here: "Built into every sale.",
    sourceIds: ["au-act-49-2026", "ato-cgt-reform"],
  },
  {
    measure: "Inflation adjustment for people who move",
    status: "Enacted, starts later",
    effect: "Indexing counts only the days you were an Australian resident since 1 July 2027.",
    here: "Built in. The enacted formula could not be read in full; this follows the exposure draft and commentary.",
    sourceIds: ["au-act-112-2026"],
  },
  {
    measure: "Value at 30 June 2027 by formula",
    status: "In force",
    effect: "Property owners can spread growth over the years held instead of getting a valuation. Parliament can still disallow it.",
    here: "Explained and tested, not used in the result.",
    sourceIds: ["au-cgt-apportioning-2026"],
  },
  {
    measure: "Home exemption for people abroad on 30 June 2027",
    status: "Unsettled",
    effect: "The law doesn't list the home exemption among those protected at the changeover.",
    here: "A warning with an amount, kept out of the result.",
    sourceIds: ["au-act-112-2026", "ato-cgt-reform"],
  },
  {
    measure: "30% minimum tax on family trusts",
    status: "Enacted, starts later",
    effect: "From 1 July 2028, with a credit for individuals that isn't refunded.",
    here: "Applied to trust income in the staying household.",
    sourceIds: ["ato-trust-minimum-tax"],
  },
  {
    measure: "Negative gearing limits on homes bought after 12 May 2026",
    status: "Enacted, starts later",
    effect: "From 2027-28, losses on affected rentals can't reduce tax on wages.",
    here: "Not modelled. The calculator uses rent after costs and never a loss.",
    sourceIds: ["au-act-49-2026", "au-act-112-2026"],
  },
  {
    measure: "Second tax band falls to 15%, then 14%",
    status: "In force",
    effect: "15% for 2026-27 and 14% from 2027-28, on income from $18,201 to $45,000.",
    here: "Built in.",
    sourceIds: ["au-rates-act"],
  },
  {
    measure: "Standard work deduction and working offset",
    status: "In force",
    effect: "Up to $1,000 off taxable pay from 2026-27, and up to $250 off tax from 2027-28.",
    here: "Built in for the staying household.",
    sourceIds: ["ato-new-individual-measures"],
  },
  {
    measure: "Extra tax on super balances above $3 million",
    status: "In force",
    effect: "Applies from 2026-27 to residents and non-residents alike.",
    here: "Not calculated. This calculator leaves super out.",
    sourceIds: ["ato-division-296"],
  },
  {
    measure: "Day-count tests for tax residency",
    status: "Proposed",
    effect: "Would replace today's fact-based tests with 183 and 45 day rules.",
    here: "Not used.",
    sourceIds: ["au-tr-2023-1"],
  },
];

export const ASSUMPTIONS: Array<{ title: string; points: string[] }> = [
  {
    title: "What is compared",
    points: [
      "Two households start on the departure date with the same assets. One stays in Sydney and one leaves.",
      "Both are followed to the same closing date and sold up the same way. The result is the difference in net wealth.",
      "Every amount is in today's dollars. Tax on gains is still worked out on what you paid, as the law does.",
      "The parts of the result always add up to the total. If they didn't, no result would show.",
    ],
  },
  {
    title: "Defaults, and why",
    points: [
      "Inflation is 2.5%, the middle of the Reserve Bank's target band. Pay, spending, rent and fees rise with it.",
      "Australian shares grow 3.5% and pay 4%; international shares grow 5.5% and pay 2%. Both total 7.5% a year, so a switch between them doesn't favour leaving.",
      "Property grows 4% and earns 2.5% after costs. Your own home saves you rent worth 3% of its value.",
      "Money from property sold on departure is invested in international shares. You can choose cash instead.",
      "A fifth of each year's share growth is sold and rebought, on both sides.",
      "These are round starting points for you to change. They are not forecasts.",
    ],
  },
  {
    title: "Australian tax",
    points: [
      "Investment income is shared evenly between two adults unless you change it.",
      "Tax thresholds are the legislated ones to June 2028, then rise with prices. That is an assumption, because the law doesn't index them.",
      "The low income reduction to the Medicare levy, the surcharge, study loans and carried-forward losses are left out.",
      "The tax on leaving is counted on departure, though the bill usually comes after you lodge.",
    ],
  },
  {
    title: "Tax abroad",
    points: [
      "Income tax and compulsory employee contributions come from each country's published schedule. Couples use the lower of joint and separate tax where the law allows a choice.",
      "Newcomer concessions are off until you pick one, because each has conditions this page can't check.",
      "Australian tax is credited abroad only up to the local tax on the same income.",
      "Thresholds abroad are assumed to rise with prices.",
      "Tax abroad on Australian property sales, estate taxes and foreign exit taxes are described but not charged.",
    ],
  },
  {
    title: "Living costs",
    points: [
      "Day-to-day prices use United Nations retail price indexes, which leave out housing. Rent uses United States government housing allowances for staff abroad. Both are set against Sydney.",
      "Rent abroad starts from what your own home would rent for, so you're compared with a similar home.",
      "School fees abroad are one published fee at one named international school, or your Australian fee if you choose that.",
    ],
  },
];

export const NOT_COVERED: string[] = [
  "Buying a home abroad. Housing abroad is always rented.",
  "Super amounts, including the extra tax on large balances and changes to self-managed funds.",
  "Land tax outside New South Wales.",
  "Exchange rate movements during the years away.",
  "Citizenship by investment programmes, and countries beyond the 32 here.",
  "Private health cover, pensions, inheritances and insurance.",
];
