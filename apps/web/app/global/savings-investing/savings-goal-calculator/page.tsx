import type { Metadata } from "next";
import { getRegistryEntry } from "@paymentcalcs/calculator-registry";
import { SavingsCalculator } from "../../../../components/breadth/savings-calculator";
import { FaqSection } from "../../../../components/seo/faq-section";
import { CalculatorStructuredData } from "../../../../components/structured-data";

const entry = getRegistryEntry("GL-SAVE-003")!;

export const metadata: Metadata = {
  title: entry.seo.title,
  description: entry.seo.description,
  alternates: { canonical: "/global/savings-investing/savings-goal-calculator" },
};

export default function Page() {
  return (
    <>
      <CalculatorStructuredData id="GL-SAVE-003" />
      <SavingsCalculator variant="goal" />
      <FaqSection items={FAQS} />
    </>
  );
}

const FAQS = [
  {
    question: "How is the required deposit worked out?",
    answer:
      "The calculator solves the future-value annuity relationship for the one unknown — the deposit per period — given your target amount, opening balance, rate, term and deposit timing. The solved deposit, rounded up to the cent, is then run through the full period-by-period projection forward, and every figure shown is read from that forward run rather than from the solve, so the deposit and the projected outcome can never disagree.",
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
];
