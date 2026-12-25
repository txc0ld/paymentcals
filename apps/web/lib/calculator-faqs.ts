import { departureTaxPack } from "@paymentcalcs/rules-au";
import type { FaqItem } from "../components/seo/faq-section";

/**
 * FAQ copy for every calculator route, keyed by registry id. Single source
 * for the HTML FaqSection blocks and the markdown twins (agent-markdown),
 * so the two representations cannot drift. Copy rules apply — general
 * information phrasing only, no statutory values (numbers live in rule
 * packs), and inline links use markdown [label](/path) syntax.
 */
export const CALCULATOR_FAQS: Record<string, FaqItem[]> = {
  "AU-BIZ-001": [
    {
      question: "How do I add GST to a price?",
      answer:
        "Select the add mode, enter the amount excluding GST, and the calculator applies the current Australian GST rate from the active rule pack to produce the GST amount and the GST-inclusive total. The rate is never hard-coded in the page. It is resolved from a versioned pack that cites the Australian Taxation Office, listed on the [sources page](/sources) with its retrieval date and content hash.",
    },
    {
      question: "How do I work out the GST included in a price?",
      answer:
        "Select the remove mode and enter the GST-inclusive amount: the calculator divides by one plus the current rate to recover the GST-exclusive amount, then reports the GST component as the difference. Working backwards from an inclusive figure is not the same operation as applying the rate forward, which is why the two modes are separate rather than one field with a toggle. Both the divisor and the rounding are shown in the working.",
    },
    {
      question: "How does GST registration work?",
      answer:
        "Registration is required once your GST turnover reaches the relevant threshold, and the calculator displays the thresholds from its registration rule pack: a general threshold, a separate threshold for non-profit bodies, the number of days you have to register after reaching it, and the categories such as taxi and ride-sourcing that must register regardless of turnover. Those figures are reference-only and never feed the arithmetic on this page. The turnover test is applied to your current or projected twelve-month turnover, and registration itself is done with the Australian Taxation Office.",
    },
    {
      question: "Why do my invoice lines not add up to the GST total?",
      answer:
        "Because GST can be rounded at the line level or at the invoice total, and the two legitimately differ by cents on a multi-line invoice. The advanced mode makes that a choice: pick per-line or invoice-total rounding and the calculator allocates the rounded total back across the lines by largest remainder, so the lines always reconcile to the total shown. The rounding level in use is stated with the result.",
    },
    {
      question: "Which sales are GST-free or input taxed?",
      answer:
        "That classification comes from the GST law and how it applies to your particular supply, so the calculator treats it as your selection rather than inferring it from an item description. Marking a line GST-free or input taxed excludes it from the GST calculation but keeps it in the invoice total. Entitlement to input tax credits on your purchases is a separate question that this calculator does not assess.",
    },
    {
      question: "Do contractors have to charge GST?",
      answer:
        "It depends on whether the contractor is registered for GST, which turns on the registration turnover thresholds shown in the calculator and on the categories that must register regardless of turnover. Where GST applies it is quoted on top of the fee and passed on to the Australian Taxation Office, so it is not part of what the contractor earns. The [contractor day rate calculator](/au/business/contractor-day-rate-calculator) keeps GST separate from income for exactly that reason.",
    },
  ],
  "AU-BIZ-006": [
    {
      question: "What does a contractor day rate need to cover compared to a salary?",
      answer:
        "A day rate has to cover everything a salary package delivers alongside the salary itself: employer super, paid annual leave, personal leave and public holidays, business overheads, and the days you are not billing. The calculator builds billable capacity from weekdays less leave, holidays and non-billable days, multiplied by your utilisation, then spreads target income, super replacement, overheads and your chosen margin across that smaller number of days. This is why the day rate lands well above a salary divided by working days.",
    },
    {
      question: "How do I convert a salary to a contractor day rate?",
      answer:
        "Enter the annual income you want to end up with as your target, add your annual overheads, super replacement percentage and margin, then set the leave, holidays and utilisation that describe your year. The calculator divides the total amount to be recovered by the billable days that remain, producing the day rate and the equivalent hourly rate. To see what a comparable salary leaves after tax, use the [take-home pay calculator](/au/pay-tax/take-home-pay-calculator).",
    },
    {
      question: "What is billable utilisation and why does it matter?",
      answer:
        "Utilisation is the share of your available working days that you actually bill, after allowing for business development, admin, training and gaps between engagements. It matters because it divides the same annual cost base across fewer days: a rate priced at full utilisation leaves nothing to absorb an unbilled week. The calculator makes utilisation an explicit input and shows the day rate at points either side of your figure so the sensitivity is visible.",
    },
    {
      question: "Do contractors get superannuation?",
      answer:
        "Independent contractors generally fund their own retirement saving out of the rate rather than receiving employer contributions, and some contracting arrangements are treated as employment for superannuation guarantee purposes depending on the terms of the contract. The calculator therefore includes an editable super replacement percentage so the rate carries an equivalent amount rather than assuming it away. Whether your arrangement attracts a superannuation guarantee obligation is a question about your contract and the law, not something the calculator determines.",
    },
    {
      question: "Is GST included in a contractor day rate?",
      answer:
        "No. Where you are registered, GST is quoted on top of the rate and is never treated as your revenue, because it is collected on behalf of the Australian Taxation Office. Switching the GST registered toggle adds the current rate from the active GST rule pack to the quoted figure while leaving the underlying rate unchanged. The [GST calculator](/au/business/gst-calculator) shows the registration turnover thresholds and the arithmetic in full.",
    },
    {
      question: "What is not included in the day rate calculation?",
      answer:
        "Income tax, business structure choices, professional indemnity and public liability insurance premiums, workers compensation and personal services income rules are outside this calculation, which the limitations panel states. Overheads are whatever annual figure you enter, so anything you leave out of that number is absent from the rate. The result is a pricing calculation, not a tax position.",
    },
    {
      question: "Do contractors pay their own super and tax?",
      answer:
        "Generally yes. Both come out of the rate, because there is no employer withholding tax each payday and no employer super guarantee contribution unless the contract is one the guarantee treats as employment. Income tax on business profit is assessed at individual marginal rates and is typically prepaid through PAYG instalments, then settled when the return is lodged, and retirement saving comes from personal contributions paid into a fund. The [pay calculator](/au/pay-tax/pay-calculator) has a sole-trader mode that shows the annual tax position on business profit.",
    },
  ],
  "AU-DEBT-001": [
    {
      question: "How are personal loan repayments calculated?",
      answer:
        "The level repayment is solved from the amount borrowed, the periodic interest rate and the number of repayments in the term, and the calculator then builds the whole amortisation schedule period by period. Each period charges interest on the balance carried into it, applies the repayment, rounds to the cent and carries the remainder forward, so the totals come from the schedule rather than from the formula alone. The final repayment is adjusted to close the balance exactly.",
    },
    {
      question: "What is the difference between the interest rate and the comparison rate?",
      answer:
        "The interest rate prices the balance; a comparison rate is a single figure that folds prescribed fees into a rate on a standardised loan size and term. This calculator does not quote a comparison rate. It takes your rate, your establishment fee and your ongoing monthly fee as separate inputs and reports the actual dollars: total interest, total fees and total paid. Comparing the total cost of two offers in dollars sidesteps the standardised assumptions a comparison rate relies on.",
    },
    {
      question: "How do fees change the cost of a personal loan?",
      answer:
        "An establishment fee is a one-off cost at the start, while a monthly service fee is charged in every period alongside the repayment, so over a long term the recurring fee usually dominates. The calculator adds both to the schedule and reports total paid including fees, not just interest. This is why two loans at the same rate can differ materially in cost.",
    },
    {
      question: "How do I compare two loan offers?",
      answer:
        "Turn on the second offer fields and enter the rival rate, term and establishment fee; both offers are run through the same schedule engine on the same amount borrowed. The comparison reports each offer's repayment, total interest and total paid, so a lower repayment achieved by a longer term shows up as a higher total cost rather than as a win. The calculator presents the two sets of numbers and does not rank them.",
    },
    {
      question: "Does making extra repayments on a personal loan save interest?",
      answer:
        "Yes, and the calculator prices it: an extra amount per period goes to principal, so the balance entering each subsequent period is lower and less interest is charged from then on. Whether your contract permits extra repayments without a fee is a matter for the loan terms, which are not modelled here. The [methodology page](/methodology/loan-calculator) lists every assumption and limitation.",
    },
    {
      question: "Is a car loan calculated the same way?",
      answer:
        "The amortisation is identical, but car finance often carries a balloon or residual amount that falls due at the end of the term. That amount reduces each repayment while leaving a lump sum outstanding at term end, which changes the total cost materially. The [car loan calculator](/au/loans-debt/car-loan-calculator) models the balloon explicitly on the same schedule engine.",
    },
  ],
  "AU-DEBT-003": [
    {
      question: "How are car loan repayments calculated?",
      answer:
        "The repayment is solved from the amount financed, the periodic rate, the term and any balloon amount, and the calculator then builds the full amortisation schedule period by period. Each period charges interest on the balance carried into it, applies the repayment, rounds to the cent and carries the remainder forward. The result reports the repayment, total interest, total paid and the payoff position at term.",
    },
    {
      question: "What is a balloon payment on a car loan?",
      answer:
        "A balloon or residual is an amount deliberately left outstanding at the end of the term, due as a lump sum on the final date. Because the schedule only has to amortise down to the balloon rather than to zero, each repayment is smaller, but the balloon reduces each repayment, not the amount you owe, so more of the balance carries interest for longer. The calculator shows the balloon due at term end beside the repayment and the total paid including it.",
    },
    {
      question: "Does a balloon payment cost more overall?",
      answer:
        "It changes the shape of the cost rather than removing it: a larger balloon lowers each repayment but leaves a higher balance accruing interest across the term, so total interest is generally higher. Enter a balloon and then clear it to see both totals on the same loan. The balloon must be smaller than the amount financed, and the calculator rejects a figure that is not.",
    },
    {
      question: "What happens at the end of a car loan with a balloon?",
      answer:
        "The balloon falls due as a lump sum on the final repayment date, and settling it typically means paying it, refinancing it or selling the vehicle, options that depend on your contract and are not modelled here. The calculator's job is to state the amount and the date it falls due. Refinancing the residual would be a new loan with its own rate, term and fees, which you can price in the [loan calculator](/au/loans-debt/loan-calculator).",
    },
    {
      question: "Can I use this for a car loan under an ABN or for business use?",
      answer:
        "The schedule mathematics is identical whether the borrower is an individual, a sole trader or a company, so repayments, total interest and the balloon behave the same for a loan taken under an ABN. What differs for business use is tax treatment (GST credits, depreciation and interest deductibility), which this calculator does not model. GST on a business purchase price can be split out in the [GST calculator](/au/business/gst-calculator).",
    },
    {
      question: "Are dealer fees and on-road costs included?",
      answer:
        "Only to the extent you include them in the amount financed and the fee fields, which cover an establishment fee and an ongoing monthly fee. Registration, vehicle duty, insurance and dealer charges are not sourced by the calculator. Add anything financed into the loan amount so the schedule charges interest on it. The [methodology page](/methodology/car-loan-calculator) lists the assumptions in full.",
    },
  ],
  "AU-DEBT-012": [
    {
      question: "How long will it take to pay off my credit card?",
      answer:
        "The calculator simulates monthly statement cycles: each cycle charges interest on the opening balance, applies your payment and any card fee and new spending, and carries the closing balance into the next cycle until it reaches zero. The payoff time therefore comes from the cycle-by-cycle ledger rather than a rule of thumb. It reports the number of cycles, the payoff date and the total interest charged along the way.",
    },
    {
      question: "Why do minimum payments take so long to clear a balance?",
      answer:
        "Because a minimum is calculated as a percentage of the balance subject to a dollar floor, it shrinks as the balance shrinks, so each cycle repays a little less principal than the last. The calculator runs the minimum-only strategy and a fixed-payment strategy on the same balance, rate and minimum rule, and reports the cycles and total interest for each. The gap between the two totals is the cost of letting the payment fall with the balance.",
    },
    {
      question: "How is the credit card minimum payment worked out?",
      answer:
        "The minimum here is the greater of a percentage of the balance and a dollar floor, both of which are editable fields because card contracts differ. The calculator uses whatever percentage and floor you enter rather than assuming an industry standard. Check your card's terms and set them to match. The cycle table shows the minimum computed for each statement period.",
    },
    {
      question: "How much interest will I save by paying more than the minimum?",
      answer:
        "Select the fixed-payment strategy and enter an amount: the calculator reruns the same balance under both strategies and reports the difference in cycles and in total interest. Because a fixed payment does not shrink with the balance, more of it goes to principal each cycle and the compounding works in your favour. The result states both totals rather than nominating a target payment.",
    },
    {
      question: "What happens when a balance transfer promotional rate ends?",
      answer:
        "The calculator applies the promotional rate up to the expiry date you enter and the standard rate from that exact date onward, on the cycle the date falls in. Any balance still outstanding at expiry starts accruing at the higher rate immediately, which is where most of the interest in a transfer scenario is generated. The [methodology page](/methodology/credit-card-payoff-calculator) sets out how the cycles and the expiry date are handled.",
    },
    {
      question: "Does new spending on the card change the payoff time?",
      answer:
        "Yes. New spending is added to the balance in the cycle it occurs, so it both extends the schedule and increases the interest charged from that point. Enter a monthly spending figure to see the effect, or leave it at zero to model a card you have stopped using. If you are weighing consolidating the balance into a fixed-term loan, the [loan calculator](/au/loans-debt/loan-calculator) prices that alternative in total dollars.",
    },
  ],
  "AU-HOME-001": [
    {
      question: "How are mortgage repayments calculated in Australia?",
      answer:
        "The level repayment is solved from the loan amount, the periodic interest rate and the number of repayments left in the term, then this calculator builds the whole schedule repayment by repayment rather than stopping at the formula. Each period charges interest on the balance carried into it, subtracts the repayment, rounds to the cent and carries the remainder forward, so the interest and payoff figures come from the ledger itself. The [methodology page](/methodology/mortgage-repayment-calculator) sets out the formulas and the working panel shows every assumption.",
    },
    {
      question: "Does paying fortnightly instead of monthly reduce interest?",
      answer:
        "Changing the repayment frequency changes the schedule, and the calculator recomputes it from scratch at weekly, fortnightly or monthly rather than scaling one answer into another. Two effects are mixed together: interest is charged over shorter periods, and a repayment set at half the monthly amount every fortnight pays more per year than twelve monthly repayments. Switch the frequency field to see both the repayment and the lifetime interest recalculated on the new schedule.",
    },
    {
      question: "What is the total cost of a mortgage?",
      answer:
        "Total paid is every scheduled repayment added up plus any fees you enter, and total interest is that figure less the amount borrowed. The calculator reports both alongside the payoff date and the number of repayments, so the headline repayment is never the only number on screen. An annual package fee, if you enter one, is added to the schedule rather than quoted separately.",
    },
    {
      question: "Why is the final mortgage repayment a different amount?",
      answer:
        "Rounding each repayment to the cent leaves a small residue that accumulates over hundreds of periods, so the last repayment is adjusted to close the balance at exactly zero. The calculator makes that adjustment explicitly and caps it, rather than letting a rounding drift accumulate into the totals. You can see the closing balance move to zero in the schedule.",
    },
    {
      question: "Does the calculator model rate changes, offsets or extra repayments?",
      answer:
        "This calculator holds the rate constant for the whole term so the schedule is comparable end to end. Dated rate changes, offset balances, extra repayments and fee events are modelled on the full scheduled ledger in the [mortgage simulator](/au/property-mortgage/mortgage-simulator), which reconciles the balance on every period. Use this page for a clean baseline and the simulator when events land on specific dates.",
    },
  ],
  "AU-HOME-002": [
    {
      question: "What is a mortgage simulator?",
      answer:
        "It runs your loan forward on a scheduled ledger, one repayment period at a time, with dated events applied on the periods they actually fall in. Rate changes, extra repayments, offset balances and fees each land on their own date instead of being averaged across the term. Every period is reconciled (opening balance plus interest less repayment must equal the closing balance), and a reconciliation failure stops the result rather than being shown as a warning; the [methodology page](/methodology/mortgage-simulator) lists the invariants.",
    },
    {
      question: "How do I compare two mortgage scenarios?",
      answer:
        "Switch the simulator into compare mode and edit scenario A and scenario B separately; both run through the same ledger on the same loan so the difference is attributable to the events you changed. The results show each scenario's total interest and payoff date alongside the interest difference and the time difference between them. Nothing is inferred about which scenario suits you. The calculator reports the two schedules and the gap.",
    },
    {
      question: "Does the simulator model daily interest accrual?",
      answer:
        "No. Interest is accrued per repayment period, and daily accrual is not modelled in this release, which the limitations panel states on every result. Contracts that accrue daily and debit monthly will differ from this schedule by small amounts that grow with the term. The period basis is shown with the working so the difference is visible rather than hidden.",
    },
    {
      question: "How does an offset balance change the simulation?",
      answer:
        "An offset balance is netted against the loan balance before interest is charged for that period, so it lowers the interest component without reducing the amount you owe. The simulator keeps the offset money separate from principal in every row, which is why it still shows as cash available. For an offset-only view, the [offset account calculator](/au/property-mortgage/offset-account-calculator) runs the same ledger with the offset inputs brought forward.",
    },
    {
      question: "Are the simulator's interest rates real lender rates?",
      answer:
        "No. Every rate in the simulator is a figure you enter, including the dated changes. The calculator holds no lender pricing and makes no forecast of where rates go next. It reports what the schedule does at the rates and dates you supply, with those inputs listed in the assumptions.",
    },
    {
      question: "Why does the payoff date move when I add a fee?",
      answer:
        "Fees are charged to the ledger on their dates, so they either increase the balance interest is charged on or consume part of a repayment that would otherwise have reduced principal. Either way the schedule takes longer to close and the payoff date shifts. The schedule rows show the period each fee lands in.",
    },
  ],
  "AU-HOME-004": [
    {
      question: "How much interest do extra mortgage repayments save?",
      answer:
        "The saving is the difference between two full schedules: your loan with the extra repayments and the same loan without them, each run repayment by repayment on a scheduled ledger. Because every extra dollar reduces the balance that the next period charges interest on, the saving compounds and cannot be read off a simple formula. The result shows interest saved, time saved and the interest total under each schedule side by side.",
    },
    {
      question: "How do extra repayments shorten a home loan term?",
      answer:
        "An extra repayment goes entirely to principal, so the balance entering the next period is lower and more of the scheduled repayment goes to principal from then on. The loan closes when the ledger reaches a zero balance, which happens earlier than the contracted term. The calculator reports the new payoff date, the number of repayments under each schedule and the years and months saved.",
    },
    {
      question: "Is it better to make regular extra repayments or one lump sum?",
      answer:
        "The calculator prices both and shows the difference rather than ranking them: enter an amount per repayment period, a one-off lump sum on a chosen date, or both. A lump sum paid earlier sits against the balance for more periods, while regular extras build up gradually. The ledger applies each on its own date so timing is reflected, not assumed. Compare the two interest-saved figures to see the trade-off in dollars.",
    },
    {
      question: "Do extra repayments stay available if I need the money back?",
      answer:
        "Money paid into the loan reduces the balance and whether you can draw it back depends on the redraw terms in your contract, which this calculator does not model. Money held in an [offset account](/au/property-mortgage/offset-account-calculator) instead reduces the interest charged while remaining yours to withdraw. The comparison panel shows both paths on the same loan so the interest saving and the access difference are visible together.",
    },
    {
      question: "Does the calculator account for extra repayment limits or fees?",
      answer:
        "No. Annual extra repayment caps, break costs on fixed rates and redraw fees vary by contract and are not modelled here, which the limitations panel states. The schedule assumes every extra repayment you enter is accepted on its date. Check the caps in your loan contract before treating the saving as achievable.",
    },
  ],
  "AU-HOME-006": [
    {
      question: "What is an offset account and how does it reduce interest?",
      answer:
        "An offset account is a transaction account linked to your home loan whose balance is netted against the loan balance before interest is charged. This calculator applies that netting in every repayment period of a scheduled ledger, so a dollar sitting in the offset removes a period of interest on a dollar of loan without repaying any of it. The interest saved compounds, because a smaller interest charge leaves more of each repayment to reduce principal.",
    },
    {
      question: "Is an offset account better than making extra repayments?",
      answer:
        "On interest alone the two are close, because both reduce the balance that interest is charged on. The calculator runs both on the same loan and shows the interest saved and time saved for each. The difference is access: offset money stays yours to withdraw at any time, while money paid into the loan is gone into the balance and redraw depends on your contract. The [extra repayments calculator](/au/property-mortgage/extra-repayments-calculator) prices the other side of that comparison in full.",
    },
    {
      question: "How much do I need in an offset account for it to be worth it?",
      answer:
        "Enter your offset balance and the calculator prices the exact interest saved over the life of the loan against a baseline with no offset. Because the saving scales with the balance and the rate, there is no universal threshold. The figure to weigh it against is the account fee or the interest you forgo elsewhere, which you enter yourself. The result also shows the cash still sitting in the offset, labelled as available rather than repaid.",
    },
    {
      question: "Does money in an offset account reduce my loan balance?",
      answer:
        "No. The loan balance is unchanged and the offset money remains in your account. Only the interest calculation treats the two as netted, which is why the schedule shows the offset cash separately from principal in every row. Withdrawing from the offset raises the interest charged from that period onward, and the calculator applies a one-off withdrawal on the date you set.",
    },
    {
      question: "How is offset interest calculated on this site?",
      answer:
        "The offset is applied against the loan balance in each repayment period of the ledger, and interest is charged on the netted amount for that period. Daily accrual is not modelled in this release, so contracts that offset daily and debit monthly will differ by small amounts, which the limitations panel states on every result. The working panel shows the netted balance and the interest charge for each period.",
    },
  ],
  "AU-HOME-007": [
    {
      question: "How much will my mortgage repayment go up if rates rise?",
      answer:
        "Enter your loan, the new rate and the date it takes effect, and the calculator reruns the whole schedule on a ledger with the old rate applying up to that date and the new rate after it. It reports the repayment before the change, the repayment after it and the difference per week, fortnight or month. The lifetime interest is also recomputed against an otherwise identical schedule at the unchanged rate.",
    },
    {
      question: "What happens to my loan term when interest rates change?",
      answer:
        "It depends on which policy your lender applies, and the calculator makes that an explicit choice rather than an assumption. Under keep-repayment the amount you pay stays the same and the payoff date moves; under recalculate-to-term the repayment is re-solved so the loan still closes at the original term. Switching the policy field reruns the schedule and shows the payoff date and lifetime interest under each.",
    },
    {
      question: "Why does a small rate change cost so much over the life of a loan?",
      answer:
        "Because the extra interest is charged on the outstanding balance in every remaining period, and a higher interest charge leaves less of each repayment to reduce principal, which raises the balance the next period is charged on. The calculator captures that compounding by rerunning the full schedule rather than multiplying the rate difference by the balance. The interest difference shown is measured against the unchanged-rate schedule over the whole term.",
    },
    {
      question: "Does the calculator predict future interest rate movements?",
      answer:
        "No. Every rate and every effective date is a figure you enter, and the calculator holds no forecast, no lender pricing and no view on where rates go. It reports what the schedule does under the change you specify, with the inputs listed in the assumptions panel.",
    },
    {
      question: "Can I model more than one rate change?",
      answer:
        "This page models a single change on a single date so the before-and-after comparison stays clean. A sequence of dated rate changes, together with extra repayments, offsets and fees, runs on the full scheduled ledger in the [mortgage simulator](/au/property-mortgage/mortgage-simulator). Both pages use the same period-by-period engine and reconcile the balance on every period.",
    },
  ],
  "AU-HOME-012": [
    {
      question: "Is it worth refinancing a home loan?",
      answer:
        "The calculator answers that mechanically: it runs your current loan and the new offer as two full schedules and compares their cumulative cash flows, including switching costs, cashback and the residual balance left on each loan at the same horizon. The trade-off consists of a lower repayment stream on one side against the net switching cost and any change in remaining term on the other. It reports where those cumulative flows cross and the position at that horizon, and leaves the decision to you.",
    },
    {
      question: "How is the refinance break-even point calculated?",
      answer:
        "The calculator builds a running cumulative difference between the two loans, period by period, and the break-even is the first date that difference turns positive and stays positive. Comparing a single repayment against the switching cost would miss this, because the two loans can have different terms and leave different balances outstanding. If the cumulative advantage crosses zero more than once, the result flags it and reports the first sustained crossing rather than the first touch.",
    },
    {
      question: "What costs are included in a refinance comparison?",
      answer:
        "Switching costs you pay in cash, switching costs added to the new loan balance and any cashback are all entered separately, because they hit your position at different times and in different ways. Financed costs increase the balance interest is charged on for the rest of the term, while a cash cost is spent once. The result reports the net switching cost as upfront plus financed less cashback, alongside the repayment difference and the new loan's lifetime interest.",
    },
    {
      question: "Why does the comparison include the loan balance and not just repayments?",
      answer:
        "Because a lower repayment achieved by extending the term leaves you owing more at any given date, and a comparison of repayments alone would score that as a gain. The calculator therefore reports an economic position at each horizon: cumulative cash plus the residual balance on each loan. The table breaks this into cash, residual and economic columns at two years, five years and the common horizon.",
    },
    {
      question: "Does the calculator include break costs on a fixed rate?",
      answer:
        "Only if you enter them as a switching cost. The calculator holds no lender pricing and cannot look up your break fee, discharge fee or new lender's charges. Ask your current lender for a payout figure and enter it in the cash or financed switching cost field. The [methodology page](/methodology/refinance-calculator) lists what is and is not modelled.",
    },
  ],
  "AU-HOME-017": [
    {
      question: "How is stamp duty calculated in NSW, VIC and QLD?",
      answer:
        "Every Australian state and territory charges general transfer duty on a sliding bracket scale: the dutiable value falls into a band, and duty is a fixed base for that band plus a rate applied to the amount above the band's floor. The states differ in how that rate is expressed. Some per $100 or part thereof, some as a percentage of the excess, and one applies a statutory formula before percentage slabs, and this calculator uses each jurisdiction's own method rather than a single approximation. The published rates come from the active rule pack for the state you select, each citing its revenue office on the [sources page](/sources).",
    },
    {
      question: "Who is eligible for first home buyer stamp duty concessions?",
      answer:
        "Eligibility is assessed by the state or territory revenue office, not by this calculator, and typically turns on matters it does not hold: prior property ownership, residence requirements, citizenship or residency status and the property's use. What the calculator does is price the published concession schedule: select a buyer type and it applies that scheme's own rate table from its separate rule pack, showing the concessional duty beside the general-rate figure for the same value. Buyer-type concessions are offered for the jurisdictions whose published schedules have been transcribed and verified; elsewhere only the general rate is available and the calculator says so.",
    },
    {
      question: "Which states does this stamp duty calculator cover?",
      answer:
        "All eight states and territories have a general transfer duty rule pack, each sourced from that jurisdiction's revenue office with the retrieval date and a content hash recorded. Buyer-type concession schedules are priced for the subset of jurisdictions whose published schemes have been transcribed, and the buyer type field only offers the schemes that exist in a verified pack. If a jurisdiction's rules cannot be resolved, the calculator blocks with a rule-unavailable state instead of substituting another state's rates.",
    },
    {
      question: "Is stamp duty calculated on the purchase price or the property value?",
      answer:
        "Duty is assessed on the dutiable value, which the revenue office determines and which may differ from what you paid, commonly the greater of the consideration and the market value. This calculator uses the figure you enter as the dutiable value and states that assumption in the limitations panel. Where a revenue office assesses a different value, the duty will differ accordingly.",
    },
    {
      question: "What is not included in this stamp duty estimate?",
      answer:
        "Foreign-purchaser surcharges, pensioner and off-the-plan schemes, other exemptions, land tax and the GST treatment of new dwellings are not modelled, and the limitations panel lists this on every result. Mortgage registration and transfer fees are also outside general transfer duty. To add conveyancing, inspection and other upfront amounts to the duty figure, use the [property buying costs calculator](/au/property-mortgage/property-buying-costs-calculator).",
    },
    {
      question: "When is stamp duty payable?",
      answer:
        "Payment deadlines are set by each jurisdiction's duties legislation and are usually tied to settlement or the date of the dutiable transaction, so the timing comes from your revenue office and your conveyancer rather than from this calculator. What the calculator provides is the amount at the published rates for the value and buyer type you select, with the source and retrieval date shown. Treat it as an estimate to plan against, not an assessment.",
    },
  ],
  "AU-HOME-018": [
    {
      question: "What are the upfront costs of buying a house in Australia?",
      answer:
        "The largest is usually general transfer duty, which this calculator computes from the published rates in the active rule pack for the state or territory you select. Around it sit costs that vary by transaction rather than by statute. Conveyancing or legal fees, building and pest inspections, lenders mortgage insurance, loan application and registration fees, and moving costs, which you enter yourself. The result adds your entered amounts to the duty figure and reports the total cash needed at settlement.",
    },
    {
      question: "How much cash do I need to buy a property?",
      answer:
        "Cash at settlement is your deposit plus the upfront costs, and this calculator covers the costs side: duty at the published rates for your jurisdiction plus every amount you enter. Work out the deposit for a given price and loan-to-value ratio in the [home deposit calculator](/au/property-mortgage/home-deposit-calculator), then add the total from this page. Neither figure includes ongoing costs such as council rates, strata levies or insurance.",
    },
    {
      question: "Does this calculator include stamp duty concessions?",
      answer:
        "Yes, where a jurisdiction's published concession schedule has been transcribed into a verified rule pack. Selecting a buyer type prices that scheme from its own rate table and shows the concessional duty beside the general-rate figure for the same value. Eligibility is assessed by the revenue office rather than here. The [stamp duty calculator](/au/property-mortgage/stamp-duty-calculator) shows the same figures with the full bracket ladder.",
    },
    {
      question: "Does this calculate conveyancing fees?",
      answer:
        "Conveyancing and legal fees are professional charges set by the conveyancer or solicitor you engage rather than by statute, so there is no published rate table for the calculator to source them from. Enter the fee you have been quoted and it is added to the duty figure alongside your other upfront costs. The duty component itself always comes from the official rate table for the state or territory selected.",
    },
    {
      question: "Is lenders mortgage insurance included in the buying costs?",
      answer:
        "Only if you enter it. LMI premiums are set by insurers and vary with the loan-to-value ratio, the loan size and the lender, so the calculator holds no pricing table for them. Your lender can quote the premium for your loan, and it goes into the costs you enter. The ratio that drives it can be checked in the [LVR calculator](/au/property-mortgage/lvr-calculator).",
    },
    {
      question: "Why does the duty figure change when I change state?",
      answer:
        "Each state and territory has its own duty rate table, thresholds, concession schemes and surcharge rules, and the calculator resolves a separate rule pack for the jurisdiction you select. Nothing is carried over from the previously selected state, and if a jurisdiction's pack cannot be resolved the calculator blocks rather than substituting another state's rates. The source and retrieval date for the pack in use are shown with the result.",
    },
  ],
  "AU-HOME-019": [
    {
      question: "How much deposit do I need to buy a house in Australia?",
      answer:
        "The deposit follows from the property price and the loan-to-value ratio you are borrowing at: the loan is the price times the LVR, and the deposit is the remainder. This calculator works it out for the LVR you choose and also lays out the same price at each of the LVR bands lenders commonly reference, so you can see how the deposit moves band by band. It then adds the upfront costs you enter to give the total cash needed.",
    },
    {
      question: "Is the deposit the only cash I need at settlement?",
      answer:
        "No. Transfer duty, conveyancing, inspections, loan fees and any lenders mortgage insurance are payable on top, which is why this calculator reports total cash needed as deposit plus the costs you enter. It does not source those costs for you. The [property buying costs calculator](/au/property-mortgage/property-buying-costs-calculator) prices duty from the published rates for your state and lets you add the rest.",
    },
    {
      question: "How long will it take to save a house deposit?",
      answer:
        "Enter what you have saved so far, what you save each month and the interest your savings earn, and the calculator projects the balance forward until it reaches the deposit plus costs, reporting the amount still to save. The projection compounds the interest rate you enter on the growing balance rather than assuming a flat rate of accumulation. It makes no allowance for changes in the property price while you save.",
    },
    {
      question: "What deposit avoids lenders mortgage insurance?",
      answer:
        "Lenders generally require LMI above a threshold loan-to-value ratio, and both the threshold and the premium are set by each lender and insurer rather than by statute, so this calculator does not assert one. What it shows is the deposit and loan implied by each common LVR band on your price. Check the ratio itself in the [LVR calculator](/au/property-mortgage/lvr-calculator) and ask your lender for their threshold and premium.",
    },
    {
      question: "Does a bigger deposit reduce my repayments?",
      answer:
        "A larger deposit means a smaller loan, and a smaller loan carries a lower repayment and less total interest at the same rate and term. This calculator reports the loan amount for each deposit and LVR band; to price the repayment and lifetime interest on that loan amount, run it through the mortgage repayment calculator. A lower LVR may also affect the rate a lender offers, which is a matter for the lender rather than this calculation.",
    },
  ],
  "AU-HOME-020": [
    {
      question: "What is LVR and why does it matter?",
      answer:
        "The loan-to-value ratio is the loan amount divided by the property value, expressed as a percentage. Borrow $400,000 against a $500,000 property and the LVR is 80%. Lenders use it as a measure of how much of the purchase is funded by debt, and it commonly feeds their pricing, their lenders mortgage insurance requirement and their credit policy. This calculator computes the ratio from the two figures you enter and marks it against the bands lenders commonly reference.",
    },
    {
      question: "How do I calculate loan to value ratio?",
      answer:
        "Divide the loan amount by the property value and multiply by one hundred. The subtlety is which value applies: for a purchase, lenders generally use the lower of the price and their own valuation, and for an existing loan they use a current valuation rather than what you originally paid. Enter the value your lender would use to get a ratio that matches theirs.",
    },
    {
      question: "What LVR do I need to avoid lenders mortgage insurance?",
      answer:
        "The threshold is set by each lender and its insurer rather than by statute, so this calculator shows where your ratio sits among the common bands instead of asserting a cut-off. Crossing below a band boundary can change both the LMI requirement and the rate on offer. To see the deposit each band implies on a given price, use the [home deposit calculator](/au/property-mortgage/home-deposit-calculator).",
    },
    {
      question: "Does my LVR change over time?",
      answer:
        "Yes, in both directions: each repayment reduces the loan balance and lowers the ratio, while a change in the property's value moves it too. Because this calculator takes a value and a loan amount as inputs, you can recompute the ratio by entering a current balance and a current valuation. The [mortgage repayment calculator](/au/property-mortgage/mortgage-repayment-calculator) shows the balance at each point of the schedule.",
    },
    {
      question: "Is LVR calculated before or after upfront costs?",
      answer:
        "LVR is the loan against the property value, so transfer duty, conveyancing and other upfront costs sit outside the ratio even though they consume the same savings. Paying costs from your deposit reduces what is left to put towards the purchase, which raises the loan and therefore the LVR. Enter the loan amount you will actually draw to get the ratio your lender will see.",
    },
  ],
  "AU-HOME-022": [
    {
      question: "How much can I borrow for a home loan?",
      answer:
        "This calculator produces an indicative range rather than a figure. It takes the monthly surplus left after your entered living expenses and existing debt repayments, treats that whole surplus as the repayment on a thirty-year loan, and prices the loan that surplus would support at your rate plus an assessment buffer. The range comes from pricing that same surplus at two rates half a percentage point apart, and the working panel shows the surplus and the assessed rate used.",
    },
    {
      question: "Is a borrowing estimate the same as pre-approval?",
      answer:
        "No, and the calculator is labelled as an estimate throughout for that reason. Lenders apply their own rate buffers, expense benchmarks, income shading, credit policy and serviceability tests, and they verify your income and liabilities, none of which happens here. A result from this page carries no weight with any lender and the amount they assess can differ materially.",
    },
    {
      question: "What is a serviceability buffer?",
      answer:
        "It is an allowance added to the interest rate when testing whether repayments remain manageable if rates rise. This calculator makes the buffer an editable input rather than a hidden constant, and adds it to your rate to get the assessed rate the borrowing range is priced at. Lenders set their own buffers under their credit policy, so raise or lower the field to see how sensitive the range is to it.",
    },
    {
      question: "What expenses do lenders count when assessing a home loan?",
      answer:
        "Lenders assess declared living expenses against their own benchmark and take the higher figure, then add existing debt repayments and the limits on credit cards and other facilities. This calculator applies an editable expense floor to what you enter so a low expense figure does not inflate the estimate, and subtracts your entered debt repayments in full. Card limits, dependants and income shading are not modelled here.",
    },
    {
      question: "Does the estimate include stamp duty and deposit?",
      answer:
        "No. The range is what a monthly surplus could service, not what you can afford to buy. The purchase price you can reach also depends on your deposit and the upfront costs. Work the deposit out in the [home deposit calculator](/au/property-mortgage/home-deposit-calculator), add duty and fees in the [buying costs calculator](/au/property-mortgage/property-buying-costs-calculator), then read this range as the borrowing side of the same sum.",
    },
  ],
  "AU-PAY-001": [
    {
      question: "How is take-home pay calculated in Australia?",
      answer:
        "Take-home pay is gross cash income less income tax, the Medicare levy and any surcharge, and any compulsory study-loan repayment, using the brackets and thresholds in the ATO-sourced rule pack for the financial year selected. This calculator works out the annual position first and then reports the pay-cycle figures alongside it. Employer super sits on its own line because it is paid to a fund rather than received as cash.",
    },
    {
      question: "What is the difference between the tax you owe and the tax withheld from your pay?",
      answer:
        "The tax you owe is the annual liability assessed on your income for the whole financial year; the tax withheld is what an employer sends to the ATO each pay under the published PAYG schedule for that pay cycle. These are two separate engines here, and the annual figure is never divided by the number of pays to produce the withheld one. The results show annualised withholding, annual liability and the variance between them, which is the amount that settles when a return is lodged. The [PAYG withholding calculator](/au/pay-tax/payg-withholding-calculator) shows the schedule coefficients behind the withheld figure.",
    },
    {
      question: "Is superannuation part of take-home pay?",
      answer:
        "No. Employer super is paid to a super fund and never reaches you as cash, so it is reported separately from the net figure rather than inside it. If the amount entered is a total package that already includes super, switching on the package toggle derives the base salary from it, applying the maximum contribution base where the rule pack says it applies.",
    },
    {
      question: "How does salary sacrificing into super change take-home pay?",
      answer:
        "Salary sacrifice is a pre-tax deduction, so it lowers the taxable income the annual engine assesses and therefore lowers income tax, while also lowering the cash received. The sacrificed amount is added back for the Medicare levy surcharge and study-loan repayment income tests, so those obligations are not reduced by it. Enter an annual amount under super and packaging in advanced mode to see every line move, or use the [super contributions calculator](/au/pay-tax/super-contributions-calculator) to check the concessional cap at the same time.",
    },
    {
      question: "What is the Medicare levy surcharge?",
      answer:
        "The Medicare levy surcharge is an extra levy that applies to people without private hospital cover whose income for surcharge purposes exceeds the thresholds published for the year. It is distinct from the ordinary Medicare levy and appears on its own line in the annual tax position. Set the private hospital cover toggle and the family status fields to see whether the surcharge applies at the thresholds in the resolved rule pack.",
    },
    {
      question: "What is SAPTO?",
      answer:
        "SAPTO is the seniors and pensioners tax offset, a non-refundable offset for Australian residents who meet the ATO age and pension eligibility conditions. It is applied against income tax after the low income tax offset and cannot on its own produce a refund. Switching on the SAPTO field and choosing the matching status includes it in the annual liability at the amounts in the rule pack for the selected year.",
    },
    {
      question: "How is tax different for sole traders?",
      answer:
        "A sole trader pays the same individual marginal rates on business profit that an employee pays on salary, because business income is assessed in the individual's own tax return. The difference is collection: there is no employer withholding tax each payday, so the tax is typically prepaid through PAYG instalments and settled when the return is lodged. The sole-trader mode here shows the annual position on business profit and applies the small business income tax offset where it is claimed.",
    },
    {
      question: "What is the small business income tax offset?",
      answer:
        "It is an offset for sole traders and for individuals with a share of net small business income from a partnership or trust. It is computed on the proportion of income tax attributable to that business income and is capped at the maximum published for the year. Eligibility, including the aggregated turnover threshold, is assessed on the tax return rather than here, and every value used comes from the active ATO-sourced rule pack.",
    },
  ],
  "AU-PAY-002": [
    {
      question: "How do I work out my take-home pay after tax?",
      answer:
        "Start from gross cash income, subtract income tax at the brackets in the ATO-sourced rule pack for the year selected, then subtract the Medicare levy, any surcharge and any compulsory study-loan repayment. What remains is take-home pay, and this calculator shows it per year and per pay cycle with each deduction on its own line. Any pre-tax and post-tax deductions entered are applied at the correct step rather than lumped together.",
    },
    {
      question: "Why is my take-home pay not my annual salary divided by the number of pays?",
      answer:
        "Because the amount an employer withholds each pay follows the ATO schedule for that pay cycle, which rounds within each period and is calculated independently of the annual assessment. The annual liability is worked out on your income for the full year, so the two figures rarely divide evenly into one another. The withholding panel shows the annualised withheld amount and its variance from the annual liability, and the [PAYG withholding calculator](/au/pay-tax/payg-withholding-calculator) shows the published coefficients that produce it.",
    },
    {
      question: "Do study loan repayments come out of take-home pay?",
      answer:
        "The compulsory repayment is assessed annually on repayment income and reduces the net annual figure shown here. During the year an employer withholds a separate study-loan component each pay, which accumulates towards that assessed amount rather than being the amount itself. Switching on the study-loan toggle adds both the annual repayment and its per-pay withholding component; the [HELP repayment calculator](/au/pay-tax/help-repayment-calculator) breaks the annual figure down against the published thresholds.",
    },
    {
      question: "Does take-home pay include employer super?",
      answer:
        "No. Employer super is paid to a super fund, so it is reported on its own line and excluded from the net cash figure. If the salary entered is a package that already includes super, switching on the package toggle derives the base salary before tax is applied to it.",
    },
    {
      question: "Which deductions reduce the tax on my pay?",
      answer:
        "Work-related deductions and pre-tax deductions such as salary sacrifice reduce taxable income, so they reduce income tax and the Medicare levy. Post-tax deductions come out of net cash and do not change the tax calculated. Salary sacrifice and reportable fringe benefits are added back for the surcharge and study-loan income tests, so they do not reduce those amounts.",
    },
  ],
  "AU-PAY-003": [
    {
      question: "What is the difference between gross pay and net pay?",
      answer:
        "Gross pay is the amount agreed before any tax or deductions; net pay is what reaches your bank account after them. In Australia the gap is made up of income tax, the Medicare levy, any Medicare levy surcharge and any compulsory study-loan repayment, plus any deductions you have arranged. This calculator shows each of those lines between the two figures.",
    },
    {
      question: "How do I convert a gross salary to net pay?",
      answer:
        "Apply the income tax brackets in the ATO-sourced rule pack for the financial year selected to taxable income, add the Medicare levy and any surcharge, subtract any offsets, then subtract any compulsory study-loan repayment from gross cash income. The result is net annual cash, which is then expressed at each pay frequency. The working tab shows every intermediate figure and the source of the rates used.",
    },
    {
      question: "What is taken out of gross pay in Australia?",
      answer:
        "Income tax at the statutory brackets, the Medicare levy, the Medicare levy surcharge where private hospital cover is not held and income exceeds the published thresholds, and any compulsory study or training support loan repayment. Pre-tax deductions such as salary sacrifice come out before tax is calculated, and post-tax deductions come out of the remaining cash. Employer super is not taken out of gross pay. It is paid on top, unless the figure entered is a package that includes it, which the [salary including super calculator](/au/pay-tax/salary-including-super-calculator) handles directly.",
    },
    {
      question: "Does a gross salary include superannuation?",
      answer:
        "Usually a quoted gross salary is the base salary and employer super is paid on top, but some offers quote a total package that already includes it. The toggle on this page switches between the two treatments, and the base salary is derived when the package treatment is selected. Employer super is always reported on a separate line so it is never mistaken for cash.",
    },
    {
      question: "Why does net pay differ between weekly, fortnightly and monthly pay?",
      answer:
        "The annual net figure does not change with pay frequency, but the amount an employer withholds each period does, because the ATO schedule rounds within each pay period and is run separately for each cycle. That is why the annual columns shown here are display divisions of the annual position while the withholding figures come straight from the schedule. To work in the opposite direction and find the gross that produces a chosen net, use the [net to gross calculator](/au/pay-tax/net-to-gross-calculator).",
    },
  ],
  "AU-PAY-004": [
    {
      question: "How do I work out the gross salary needed for a target take-home amount?",
      answer:
        "There is no single formula, because tax brackets, offsets and levies make net pay a stepped function of gross pay. This calculator solves it by bisection: it repeatedly runs the full forward tax calculation on candidate gross salaries until the recomputed net matches the target you entered. The verification round-trip in the results shows the solved gross fed back through the forward engine and the residual left over.",
    },
    {
      question: "Why does the solved gross not produce the target net exactly?",
      answer:
        "Because withholding and tax amounts are rounded to whole dollars at published steps, net pay moves in small jumps rather than continuously. When a target falls inside one of those jumps the smallest gross that meets it is shown, and the residual is reported rather than hidden. If no gross in the searched range produces the target, no figure is shown at all.",
    },
    {
      question: "Can two different gross salaries produce the same net pay?",
      answer:
        "Yes. Near the Medicare levy surcharge thresholds, where private hospital cover is not held, crossing a threshold can add an amount that makes more than one gross map to the same net. The answer shown is always verified by re-running the forward calculation, but it may not be the only gross that satisfies the target, and the results say so.",
    },
    {
      question: "Does the solved figure include superannuation?",
      answer:
        "That depends on the package toggle. With it off, the result is the base salary and employer super is paid on top; with it on, the result is a total package that already contains employer super. The label above the primary figure states which of the two is being reported, and the [gross to net calculator](/au/pay-tax/gross-to-net-calculator) runs the same rules in the opposite direction.",
    },
    {
      question: "How does a study loan change the gross needed?",
      answer:
        "A compulsory study-loan repayment is an additional annual obligation assessed on repayment income, so reaching the same net cash requires a higher gross salary. Switching on the study-loan toggle includes that repayment inside every candidate the solver tests. The repayment amount itself follows the thresholds and rates in the rule pack for the year selected, which the [HELP repayment calculator](/au/pay-tax/help-repayment-calculator) sets out band by band.",
    },
  ],
  "AU-PAY-005": [
    {
      question: "What does “salary including super” mean?",
      answer:
        "It means the figure quoted is a total remuneration package that already contains the employer superannuation contribution, so the base salary you are actually paid is lower than the headline number. The alternative phrasing, base plus super, quotes the salary and pays super on top of it. This calculator takes the package figure and derives the base salary from it before any tax is applied.",
    },
    {
      question: "How do I work out base salary from a package that includes super?",
      answer:
        "The package is split so that the employer contribution, at the super guarantee rate in the rule pack for the year selected, sits on top of the derived base salary and the two together equal the package. That is a division rather than a subtraction of a percentage from the package. The result panel shows the derived base salary and the employer super amount as separate lines.",
    },
    {
      question: "What is the maximum super contribution base?",
      answer:
        "It is the quarterly earnings ceiling above which an employer is not required to provide super guarantee contributions for an employee. Once earnings in a quarter pass it, the contribution stops increasing, so a package split stops behaving proportionally at higher salaries. This calculator applies the ceiling published for the year selected, and the [super contributions calculator](/au/pay-tax/super-contributions-calculator) shows the same ceiling alongside the concessional cap.",
    },
    {
      question: "How does a package including super compare with base plus super?",
      answer:
        "For the same headline number the two treatments produce different cash pay: a package that includes super has a lower base salary, and therefore lower taxable income and lower take-home pay, than the same number quoted as base plus super. The super amount also differs, because it is calculated on the base salary in each case. Toggling the package setting here shows both outcomes on the same figure, and the [take-home pay calculator](/au/pay-tax/take-home-pay-calculator) carries the same toggle for a base-salary starting point.",
    },
    {
      question: "Which super rate does the calculator use?",
      answer:
        "By default it uses the super guarantee rate in the active ATO-sourced rule pack for the financial year selected, and that rate is displayed with the result. If an employer contributes at a higher rate, the advanced fields accept a custom percentage and every downstream figure is recalculated from it. No rate is ever assumed when the rule pack for a year cannot be resolved; the calculator reports the rules as unavailable instead.",
    },
  ],
  "AU-PAY-006": [
    {
      question: "How do I convert an hourly rate to an annual salary?",
      answer:
        "Multiply the hourly rate by the ordinary hours worked each week, then by the number of weeks paid in the year. Both of those figures are inputs here rather than assumptions, because working patterns differ. The annual salary that results is then run through the tax rules for the year selected to show take-home pay as well.",
    },
    {
      question: "How many weeks a year are used in the conversion?",
      answer:
        "The weeks paid per year field controls it, and it defaults to a full year of paid weeks. Paid annual leave is normally included in that count because it is still paid time; unpaid leave is not, so reducing the number reflects weeks with no pay. Changing the field recalculates the annual salary and every figure derived from it.",
    },
    {
      question: "Does an hourly rate include superannuation?",
      answer:
        "An hourly rate is normally the cash rate for hours worked, with employer super paid on top of it. If the rate quoted is meant to cover super as well, switching on the package toggle derives the base component before tax is applied. Employer super is always reported on its own line and never counted as take-home cash.",
    },
    {
      question: "What is my take-home pay on an hourly rate?",
      answer:
        "It is the annualised earnings from your rate and hours, less income tax at the brackets in the ATO-sourced rule pack for the year selected, the Medicare levy, any surcharge and any compulsory study-loan repayment. The result panel shows both the annual salary the rate implies and the net amount at each pay frequency. The amount an employer would deduct each pay is shown separately because it follows the ATO schedule. See the [take-home pay calculator](/au/pay-tax/take-home-pay-calculator) for the same breakdown starting from an annual figure.",
    },
    {
      question: "How do unpaid weeks change the annual figure?",
      answer:
        "Every unpaid week removes one week of earnings from the annual total, which lowers taxable income and therefore lowers both the tax and the take-home figure. Because tax brackets are progressive, the reduction in tax is not proportional to the reduction in pay. Adjust the weeks paid per year field to see the whole position recalculated, or reverse the conversion with the [salary to hourly calculator](/au/pay-tax/salary-to-hourly-calculator).",
    },
  ],
  "AU-PAY-007": [
    {
      question: "How do I convert an annual salary to an hourly rate?",
      answer:
        "Divide the annual salary by the number of weeks paid in the year, then divide that weekly figure by the ordinary hours worked each week. Both divisors are entered here rather than assumed, because working patterns and paid weeks vary. The result is labelled an implied hourly rate because it is derived from a salary rather than agreed as a rate.",
    },
    {
      question: "Does the implied hourly rate account for tax?",
      answer:
        "The headline implied rate is calculated on gross salary, so it is a pre-tax figure. The same page shows the annual tax position and net cash for that salary, so an after-tax hourly equivalent can be read from the net annual figure using the same hours and weeks. For the full deduction-by-deduction view of that salary, the [pay calculator](/au/pay-tax/pay-calculator) reports every line under the rules for the year selected.",
    },
    {
      question: "How do extra unpaid hours change the implied hourly rate?",
      answer:
        "A salaried employee is paid the same annual amount regardless of hours worked, so raising the hours per week figure lowers the implied hourly rate proportionally. That is the point of the calculation: it converts a fixed salary into a rate for the hours actually being worked. Nothing about the tax position changes, because taxable income has not changed.",
    },
    {
      question: "Is employer super included in the implied hourly rate?",
      answer:
        "No, unless the amount entered is a package that includes super and the package toggle is switched on. By default the salary is treated as base salary with employer super paid on top and reported separately, so the implied rate reflects cash salary only. Super never appears inside the hourly figure.",
    },
    {
      question: "How is paid annual leave treated in an implied hourly rate?",
      answer:
        "Paid leave is normally counted in the weeks paid per year figure, because it is paid time even though no hours are worked. Counting only weeks actually worked instead produces a higher implied rate for the same salary, so the two conventions give different answers. The field is editable so the convention is explicit rather than hidden; to go the other way, use the [hourly to salary calculator](/au/pay-tax/hourly-to-salary-calculator).",
    },
  ],
  "AU-PAY-011": [
    {
      question: "What is PAYG withholding?",
      answer:
        "PAYG withholding is the amount an employer takes out of each pay and sends to the ATO on your behalf during the year. It is worked out from the statement-of-formulas coefficients the ATO publishes for each pay cycle and each withholding scale, not from your annual tax return. This calculator applies those published coefficients directly and shows the exact row used.",
    },
    {
      question: "What is the difference between the tax you owe and the tax withheld from your pay?",
      answer:
        "The tax withheld is a pay-by-pay estimate produced by the ATO schedule for your cycle and declarations; the tax you owe is the annual liability assessed on your actual income for the whole year. The two are separate calculations and are run by separate engines here, so the withheld figure is never the annual amount divided by the number of pays. The annual reconciliation panel shows the variance that settles at tax time, and the [income tax calculator](/au/pay-tax/income-tax-calculator) shows the bracket side of that comparison.",
    },
    {
      question: "How is tax on a bonus withheld?",
      answer:
        "Bonuses, commissions and back payments are withheld under Schedule 5, and this calculator implements Method A. The payment is apportioned across the number of pay periods the schedule specifies, the regular schedule is run with and without that share, and the difference is scaled back up to give the withholding on the payment. Cents are ignored at each published step, and where the schedule caps the withholding on the additional payment the cap is applied and reported.",
    },
    {
      question: "What happens if you do not claim the tax-free threshold?",
      answer:
        "Withholding moves to the scale for employees who have not claimed it, which withholds more from every pay because no threshold amount is built into the coefficients. This is common where a second job is involved. Turning the toggle off here switches scales and the working panel names the scale and shows its coefficient table.",
    },
    {
      question: "How does a study or training support loan change withholding?",
      answer:
        "A separate study-loan component is calculated from its own published coefficient table and added to the ordinary withholding, so the total withheld each pay rises. The results show the PAYG component and the study-loan component on separate lines. That withheld amount accumulates towards the compulsory annual repayment rather than being it. The [HELP repayment calculator](/au/pay-tax/help-repayment-calculator) works out the annual figure it is counted against.",
    },
    {
      question: "Why does the amount withheld differ between weekly, fortnightly and monthly pay?",
      answer:
        "Each pay cycle has its own schedule, and the calculation rounds to whole dollars within every period, so the same annual earnings produce slightly different yearly totals depending on how often you are paid. The comparison table runs the schedule separately for each cycle on the same annual earnings rather than dividing one result. Any difference from the annual liability is reconciled when a return is lodged.",
    },
  ],
  "AU-PAY-013": [
    {
      question: "How is a HELP or HECS repayment calculated?",
      answer:
        "The compulsory repayment is worked out from repayment income against the thresholds and rates published for the financial year selected, and it is assessed on your tax return rather than charged by your fund or provider. Depending on the year, the rules either apply a single rate to the whole repayment income or apply marginal rates only to income above a threshold; the calculator uses whichever system the resolved rule pack states. The repayment rate thresholds table shows the band that was applied and the ones either side of it.",
    },
    {
      question: "What is repayment income?",
      answer:
        "Repayment income is taxable income plus reportable fringe benefits, reportable super contributions, net investment losses and exempt foreign employment income. It is deliberately broader than taxable income, so salary sacrificing into super does not reduce it. Enter that combined figure rather than salary alone for the repayment to be calculated correctly.",
    },
    {
      question: "When does HELP indexation apply?",
      answer:
        "Indexation is applied once a year, on the date stated in the resolved rule pack, to any part of the debt that has been unpaid for the number of months the rules specify. The rate is published by the ATO and is based on the lower of the CPI and the Wage Price Index. This calculator applies one published year of indexation to the balance entered and does not project any later year.",
    },
    {
      question: "Is the HECS taken out of my pay each fortnight the same as my compulsory repayment?",
      answer:
        "No. The study-loan component an employer withholds each week, fortnight or month is an estimate produced by the ATO withholding schedule, and it accumulates towards the compulsory repayment assessed on your return. The annual figure shown here is the assessed repayment, not a per-pay deduction, so the two can differ over a year. The [PAYG withholding calculator](/au/pay-tax/payg-withholding-calculator) shows the per-pay side from the published coefficients.",
    },
    {
      question: "Which loans count towards the compulsory repayment?",
      answer:
        "The rules applied here are the combined study and training support loan rules, which cover HELP and the other study and training loan types the ATO assesses together. The repayment is calculated on repayment income rather than on the loan balance, so the same amount is assessed regardless of which of those loans is held. A loan balance is only needed for the indexation figures; to see the repayment inside a full pay position, use the [take-home pay calculator](/au/pay-tax/take-home-pay-calculator).",
    },
  ],
  "AU-PAY-014": [
    {
      question: "How is income tax calculated in Australia?",
      answer:
        "Taxable income is split across the statutory brackets published for the year and the tax category, and each slice is taxed at that band's rate; the amounts are then added together. Income falling in a band is taxed only at that band's rate, which is why moving into a higher bracket never taxes the whole income at the higher rate. The bracket decomposition table shows the dollars taxed in each band and the tax on them, and it is displayed only when those rows re-add to the engine's own total.",
    },
    {
      question: "What is the difference between a marginal rate and an effective rate?",
      answer:
        "The marginal rate is the statutory rate that applies to your next dollar of income; the effective rate is total tax divided by taxable income. The effective rate is always the lower of the two under a progressive system, because earlier dollars were taxed in lower bands. Both are shown here, along with a step curve marking where your income sits.",
    },
    {
      question: "What is the low income tax offset?",
      answer:
        "The low income tax offset is a non-refundable offset that reduces income tax for lower taxable incomes and phases out as income rises. Because it is non-refundable it can reduce tax to nil but cannot generate a refund by itself. It is calculated from the amounts in the rule pack for the year selected and shown as its own line beneath the headline figure.",
    },
    {
      question: "Does this figure include the Medicare levy and study loans?",
      answer:
        "No. The headline figure is bracket tax only, before offsets and levies, and the amount after the low income tax offset is stated alongside it. The Medicare levy, the Medicare levy surcharge and compulsory study-loan repayments are separate obligations, and the [pay calculator](/au/pay-tax/pay-calculator) assembles all of them into one annual position.",
    },
    {
      question: "How is income tax different for foreign residents and working holiday makers?",
      answer:
        "Each tax category has its own published bracket ladder, so the same taxable income produces different tax. The comparison panel re-runs the same income under every category the rule pack publishes for that year, and where the ATO has not yet published brackets for a category and year, no figure is shown rather than an estimate. Employer withholding follows a separate set of scales, set out in the [PAYG withholding calculator](/au/pay-tax/payg-withholding-calculator).",
    },
  ],
  "AU-PAY-015": [
    {
      question: "How do I work out whether my pay rise kept up with inflation?",
      answer:
        "Compare what you earn now with the salary that would hold the purchasing power of your old salary at today's prices. This calculator takes the salary at your last rise, moves it by the change in the CPI index between the two quarters, and reports the figure needed to match it. Entering your current salary adds a direct comparison showing how far ahead of or behind that figure it sits.",
    },
    {
      question: "What is the CPI and where does the series come from?",
      answer:
        "The Consumer Price Index is the ABS measure of the price of a fixed basket of goods and services, published quarterly. The series used here is the ABS All groups CPI sourced through RBA table G1 and stored in a versioned rule pack with its source and retrieval date. Each selected month uses its own calendar quarter when published. Leaving the comparison month blank uses the latest quarter in the CPI rule pack. The result shows the quarters used.",
    },
    {
      question: "What is the difference between the CPI and the Wage Price Index?",
      answer:
        "The CPI measures how prices move; the Wage Price Index measures how wage rates move for the same job, excluding bonuses and changes in the composition of the workforce. Comparing the two over one window shows whether wages across the economy grew faster or slower than prices, and the wage comparison is shown only if the WPI has an observation for both CPI quarters. To see what a different salary means after tax, use the [pay calculator](/au/pay-tax/pay-calculator).",
    },
    {
      question: "What would my old salary be worth today?",
      answer:
        "Its effective value is the old salary deflated by the CPI change between the two quarters, expressed in the dollars of the starting year. The difference between that value and the unchanged salary is the purchasing power lost if the salary never moved. Both figures are shown with the cumulative CPI change and the index values behind it; the [take-home pay calculator](/au/pay-tax/take-home-pay-calculator) converts either salary into after-tax cash.",
    },
    {
      question: "Does the calculator forecast future inflation?",
      answer:
        "No. Only published quarters are used, and nothing is extrapolated or projected beyond the latest quarter in the resolved rule pack. Dates outside the published range are rejected rather than estimated. The CPI is also an economy-wide basket, so individual costs can move differently from it.",
    },
  ],
  "AU-PAY-016": [
    {
      question: "How much super does an employer have to pay?",
      answer:
        "Employers pay the super guarantee on ordinary time earnings at the rate published for the financial year, up to the maximum contribution base above which no further contribution is required. This calculator applies the rate and ceiling in the ATO-sourced rule pack for the year selected and displays both alongside the amount. The contribution goes to a super fund and is never take-home cash.",
    },
    {
      question: "What is the concessional contributions cap?",
      answer:
        "The concessional cap is the annual limit on before-tax contributions, which includes employer super guarantee amounts and any salary sacrifice or personal deductible contributions. Contributions above the cap are taxed differently, so the cap headroom and any amount over it are reported separately here. The cap figure used is the one published for the financial year selected and is shown with the result.",
    },
    {
      question: "How does salary sacrificing into super change take-home pay?",
      answer:
        "Salary sacrifice is a before-tax contribution, so it reduces taxable income and therefore income tax, while reducing the cash you receive by the amount sacrificed. It also counts towards the concessional cap alongside employer contributions, which is why the cap meter moves when you enter an amount. Sacrificed amounts are added back for the surcharge and study-loan income tests, and the [take-home pay calculator](/au/pay-tax/take-home-pay-calculator) shows the full cash effect line by line.",
    },
    {
      question: "What is Division 293 tax?",
      answer:
        "Division 293 is an additional tax on concessional contributions for people whose income plus those contributions exceeds the threshold published for the year. Where that happens, the extra tax applies to the lesser of the excess and the concessional contributions. This calculator reports the excess amount and the threshold it was measured against rather than assuming either figure.",
    },
    {
      question: "How does my super balance compare with others in my age group?",
      answer:
        "The comparison panel shows the median and average balances the ATO publishes for the age, sex and taxable income range selected, along with the number of people in that group. The figures are read cell by cell from the published statistics, so groups are never blended to fill a gap, and suppressed cells show nothing rather than an estimate. To see how employer super sits inside a whole remuneration package, use the [salary including super calculator](/au/pay-tax/salary-including-super-calculator).",
    },
    {
      question: "Do self-employed people get super?",
      answer:
        "Not from an employer. The super guarantee is an obligation on employers, and a sole trader has none, so no guarantee contribution arises from the business itself. Super for a self-employed person therefore comes from personal contributions paid into a fund out of business income. Those contributions can be claimed as a deduction where the conditions are met, and they count towards the concessional cap alongside any employer or salary sacrifice amounts from other work. Switching this calculator to self-employed removes the employer figure and measures personal contributions against the whole cap.",
    },
  ],
  "AU-PAY-017": [
    {
      question: "Does Australia have an exit tax?",
      answer:
        "There's no tax with that name, but leaving can work like one. When you stop being an Australian tax resident, CGT event I1 treats you as selling most of your investments at market value, including shares, funds, crypto and private company shares. Australian real estate is left out because Australia can still tax it later. You can choose to put the tax off, but the choice covers every asset or none and keeps them in the Australian tax net. This calculator works out the tax both ways.",
    },
    {
      question: "Do I pay capital gains tax on my home if I move overseas?",
      answer:
        `It depends on when you sell. Selling before you leave keeps the full main residence exemption. If you sell while you're a foreign resident, you generally lose the exemption for the whole time you owned it. If you let the home and move back before selling, up to ${departureTaxPack.rules.mainResidenceAbsenceYears} years of absence can stay exempt. The 2026 capital gains changes add an unsettled question for people who are overseas on 30 June 2027, so the calculator shows that as a separate warning with an amount.`,
    },
    {
      question: "Do Australians living overseas still pay Australian tax?",
      answer:
        "Once you're a foreign resident, Australia taxes only your Australian income and gains, such as rent and property you keep here. There's no tax-free threshold on rent, and no Medicare levy. Tax on interest and unfranked dividends is usually held back before you're paid, and franked dividends have no further Australian tax. The country you move to applies its own rules to the rest. The calculator adds up both sides for each year.",
    },
    {
      question: "Will moving to Dubai, Singapore or another low-tax country leave me better off?",
      answer:
        "Not always. Tax is one part of the result. Rent for a home like yours, international school fees and the growth you give up by selling property can outweigh the tax saved. The calculator includes living costs from the start and sells up both households at the same date, so the comparison is like for like. You can switch parts off to see what each one does.",
    },
    {
      question: "Which countries can I compare with Australia?",
      answer:
        "The calculator covers 32 places: Andorra, the Bahamas, Bahrain, Bermuda, the Cayman Islands, Cyprus, Greece, Hong Kong, Ireland, the Isle of Man, Italy, Japan, Malaysia, Malta, Mauritius, Monaco, New Zealand, Panama, Portugal, Qatar, Saudi Arabia, Singapore, Sint Maarten, Spain, Switzerland, Thailand, the United Arab Emirates, the United Kingdom, Uruguay, and the United States with separate results for California, Florida or Texas, and New York City. Each has its own income tax, tax on investments, newcomer concessions, visa routes, rent and school costs.",
    },
    {
      question: "How do the July 2027 capital gains changes affect leaving?",
      answer:
        "Growth up to 30 June 2027 keeps the capital gains discount. Growth after that is measured against a cost base that rises with inflation and faces a minimum tax. Leaving before the change means all of the gain falls under the older rules. Time spent as a foreign resident reduces both the discount and the inflation adjustment. Change the month you leave to see the difference.",
    },
    {
      question: "How do I stop being an Australian tax resident?",
      answer:
        "There's no form or fixed number of days. The Tax Office looks at the facts: where you live, whether you've set up a permanent home overseas, what ties you keep here and how long you plan to be away. A short contract, or family who stay in Australia, can mean you remain a resident. This calculator assumes residency ends in the month you choose and can't test whether it does. Use the [income tax calculator](/au/pay-tax/income-tax-calculator) for a normal resident year.",
    },
    {
      question: "What happens to my super when I leave Australia?",
      answer:
        "It stays where it is. Leaving doesn't trigger tax on super, and it doesn't let citizens or permanent residents withdraw it early. A self-managed fund needs its control to stay in Australia, so a long absence can put its tax status at risk. The calculator explains these rules and doesn't work out super amounts. For contributions while you're here, use the [salary sacrifice and super contributions calculator](/au/pay-tax/super-contributions-calculator).",
    },
    {
      question: "How reliable are the overseas figures?",
      answer:
        "Each fact carries a label showing whether it was read on an official page, in a professional summary, or not confirmed at all, with the date and a link. Tax rates come from published schedules. Rent uses housing allowances published for government staff, and is an estimate for some places. Visa rules change often. The evidence register in section 12 lists what stands behind each destination.",
    },
  ],
  "GL-SAVE-002": [
    {
      question: "How does compound interest work?",
      answer:
        "Compound interest is interest computed on a balance that already includes previously credited interest. Each period, the calculator applies the period rate to the current balance, adds the interest to the balance, and the next period's interest is computed on that larger amount. That is why growth accelerates over time rather than staying linear, and why the year-by-year table here shows interest earned rising even when deposits stay constant.",
    },
    {
      question: "What difference does the compounding frequency make?",
      answer:
        "The annual rate you enter is divided by the number of compounding periods per year, and interest is credited at that frequency. More frequent compounding credits interest earlier, so later periods earn interest on it sooner; the gap between monthly and yearly compounding widens as the rate and the time horizon grow. Switching the frequency here recomputes the whole schedule, so the exact difference for your inputs is visible rather than estimated.",
    },
    {
      question: "How are regular deposits treated in the calculation?",
      answer:
        "A deposit is added every compounding period, either at the start of the period (before interest is computed, so the deposit earns interest in that same period) or at the end (after interest is computed). The timing option controls which, and the assumptions panel states the setting in force. The projection is simulated period by period in exact cents rather than read off a single closed-form figure, and the working shows both.",
    },
    {
      question: "Is a compound interest projection guaranteed?",
      answer:
        "No. The projection holds the rate you entered constant for the whole term and includes no fees or tax unless you have built them into your inputs. Real accounts reprice, and returns on market investments vary from year to year. The result is general information computed from your own inputs. The assumptions are listed with the result so it is clear exactly what was, and was not, modelled.",
    },
    {
      question: "What formula does this calculator use?",
      answer:
        "The schedule is produced by simulating every compounding period: apply the period rate to the balance, round the interest to the cent, add any deposit at its configured timing. The closed-form future-value formula for an annuity is computed alongside the simulation as a cross-check and reported with the result, and the working panel shows the steps with your numbers substituted in, so the two figures can be checked against each other.",
    },
  ],
  "GL-SAVE-003": [
    {
      question: "How is the required deposit worked out?",
      answer:
        "The calculator solves the future-value annuity relationship for the one unknown, the deposit per period, given your target amount, opening balance, rate, term and deposit timing. The solved deposit, rounded up to the cent, is then run through the full period-by-period projection forward, and every figure shown is read from that forward run rather than from the solve, so the deposit and the projected outcome can never disagree.",
    },
    {
      question: "Does it matter whether deposits go in at the start or end of each period?",
      answer:
        "Yes, slightly. A deposit made at the start of a period earns interest in that same period, so the required deposit is a little lower than with end-of-period timing. The timing option controls which convention the solve uses, and the assumptions shown with the result state the setting in force.",
    },
    {
      question: "What happens if the opening balance already grows past the target?",
      answer:
        "The required deposit is floored at zero. If the opening balance compounding on its own reaches the target by the chosen date, the calculator reports that no further deposits are needed under the entered rate rather than producing a negative deposit.",
    },
    {
      question: "Why is the monthly deposit not exactly a third of the quarterly one?",
      answer:
        "Deposits are modelled at the same frequency as compounding, so monthly deposits mean twelve smaller amounts a year, each earning interest from the month it arrives, while quarterly means four larger ones arriving later on average. Earlier money compounds for longer, so the frequencies are not simple multiples of each other. The per-period figure reported is exact for the frequency selected.",
    },
    {
      question: "Is reaching the savings target guaranteed?",
      answer:
        "No. The solve holds the entered rate constant for the whole term and models no fees, tax or missed deposits. Real savings rates change and market returns vary, so the result is general information about the arithmetic of your inputs, not a prediction. Every assumption used is listed beside the result.",
    },
  ],
};

export function calculatorFaqs(id: string): FaqItem[] {
  return CALCULATOR_FAQS[id] ?? [];
}
