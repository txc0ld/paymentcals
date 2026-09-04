import type { Metadata } from "next";
import { getRegistryEntry } from "@paymentcalcs/calculator-registry";
import { SavingsCalculator } from "../../../../components/breadth/savings-calculator";
import { FaqSection } from "../../../../components/seo/faq-section";
import { RelatedCalculators } from "../../../../components/seo/related-calculators";
import { RulesFreshness } from "../../../../components/rules-freshness";
import { CalculatorStructuredData } from "../../../../components/structured-data";
import { calculatorFaqs } from "../../../../lib/calculator-faqs";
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
      <RulesFreshness id="GL-SAVE-003" />
      <FaqSection items={calculatorFaqs("GL-SAVE-003")} />
      <RelatedCalculators id="GL-SAVE-003" />
    </>
  );
}

