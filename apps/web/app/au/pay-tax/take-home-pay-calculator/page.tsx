import type { Metadata } from "next";
import { getRegistryEntry } from "@paymentcalcs/calculator-registry";
import { PayCalculator } from "../../../../components/pay/pay-calculator";
import { FaqSection } from "../../../../components/seo/faq-section";
import { RelatedCalculators } from "../../../../components/seo/related-calculators";
import { RulesFreshness } from "../../../../components/rules-freshness";
import { CalculatorStructuredData } from "../../../../components/structured-data";
import { calculatorFaqs } from "../../../../lib/calculator-faqs";
const entry = getRegistryEntry("AU-PAY-002")!;

export const metadata: Metadata = {
  title: entry.seo.title,
  description: entry.seo.description,
  alternates: { canonical: "/au/pay-tax/take-home-pay-calculator" },
};

export default function Page() {
  return (
    <>
      <CalculatorStructuredData id="AU-PAY-002" />
      <PayCalculator variant={{ calculatorId: "AU-PAY-002", primaryMetric: "netPerCycle", primaryLabel: "Take-home pay", intro: "Your pay after tax, Medicare and study-loan repayments. Employer super is shown separately." }} />
      <RulesFreshness id="AU-PAY-002" />
      <FaqSection items={calculatorFaqs("AU-PAY-002")} />
      <RelatedCalculators id="AU-PAY-002" />
    </>
  );
}

