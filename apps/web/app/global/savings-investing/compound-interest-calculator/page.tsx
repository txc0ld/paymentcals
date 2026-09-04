import type { Metadata } from "next";
import { getRegistryEntry } from "@paymentcalcs/calculator-registry";
import { SavingsCalculator } from "../../../../components/breadth/savings-calculator";
import { FaqSection } from "../../../../components/seo/faq-section";
import { RelatedCalculators } from "../../../../components/seo/related-calculators";
import { RulesFreshness } from "../../../../components/rules-freshness";
import { CalculatorStructuredData } from "../../../../components/structured-data";
import { calculatorFaqs } from "../../../../lib/calculator-faqs";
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
      <RulesFreshness id="GL-SAVE-002" />
      <FaqSection items={calculatorFaqs("GL-SAVE-002")} />
      <RelatedCalculators id="GL-SAVE-002" />
    </>
  );
}

