import type { Metadata } from "next";
import { getRegistryEntry } from "@paymentcalcs/calculator-registry";
import { CreditCardCalculator } from "../../../../components/breadth/credit-card-calculator";
import { FaqSection } from "../../../../components/seo/faq-section";
import { RelatedCalculators } from "../../../../components/seo/related-calculators";
import { RulesFreshness } from "../../../../components/rules-freshness";
import { CalculatorStructuredData } from "../../../../components/structured-data";
import { calculatorFaqs } from "../../../../lib/calculator-faqs";

const entry = getRegistryEntry("AU-DEBT-012")!;

export const metadata: Metadata = {
  title: entry.seo.title,
  description: entry.seo.description,
  alternates: { canonical: "/au/loans-debt/credit-card-payoff-calculator" },
};

export default function Page() {
  return (
    <>
      <CalculatorStructuredData id="AU-DEBT-012" />
      <CreditCardCalculator />
      <RulesFreshness id="AU-DEBT-012" />
      <FaqSection items={calculatorFaqs("AU-DEBT-012")} />
      <RelatedCalculators id="AU-DEBT-012" />
    </>
  );
}
