import type { Metadata } from "next";
import { getRegistryEntry } from "@paymentcalcs/calculator-registry";
import { HelpRepaymentCalculator } from "../../../../components/pay/help-repayment-calculator";
import { FaqSection } from "../../../../components/seo/faq-section";
import { RelatedCalculators } from "../../../../components/seo/related-calculators";
import { RulesFreshness } from "../../../../components/rules-freshness";
import { CalculatorStructuredData } from "../../../../components/structured-data";
import { calculatorFaqs } from "../../../../lib/calculator-faqs";
const entry = getRegistryEntry("AU-PAY-013")!;

export const metadata: Metadata = {
  title: entry.seo.title,
  description: entry.seo.description,
  alternates: { canonical: "/au/pay-tax/help-repayment-calculator" },
};

export default function Page() {
  return (
    <>
      <CalculatorStructuredData id="AU-PAY-013" />
      <HelpRepaymentCalculator />
      <RulesFreshness id="AU-PAY-013" />
      <FaqSection items={calculatorFaqs("AU-PAY-013")} />
      <RelatedCalculators id="AU-PAY-013" />
    </>
  );
}

