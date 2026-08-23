import type { Metadata } from "next";
import { getRegistryEntry } from "@paymentcalcs/calculator-registry";
import { SavingsCalculator } from "../../../../components/breadth/savings-calculator";
import { FaqSection } from "../../../../components/seo/faq-section";
import { CalculatorStructuredData } from "../../../../components/structured-data";

const entry = getRegistryEntry("GL-SAVE-002")!;

export const metadata: Metadata = {
  title: entry.seo.title,
  description: entry.seo.description,
  alternates: { canonical: "/global/savings-investing/compound-interest-calculator" },
};

export default function Page() {
  return (
    <>
      <CalculatorStructuredData id="GL-SAVE-002" />
      <SavingsCalculator variant="compound" />
      <FaqSection items={FAQS} />
    </>
  );
}

const FAQS = [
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
      "No. The projection holds the rate you entered constant for the whole term and includes no fees or tax unless you have built them into your inputs. Real accounts reprice, and returns on market investments vary from year to year. The result is general information computed from your own inputs — the assumptions are listed with the result so it is clear exactly what was, and was not, modelled.",
  },
  {
    question: "What formula does this calculator use?",
    answer:
      "The schedule is produced by simulating every compounding period: apply the period rate to the balance, round the interest to the cent, add any deposit at its configured timing. The closed-form future-value formula for an annuity is computed alongside the simulation as a cross-check and reported with the result, and the working panel shows the steps with your numbers substituted in, so the two figures can be checked against each other.",
  },
];
