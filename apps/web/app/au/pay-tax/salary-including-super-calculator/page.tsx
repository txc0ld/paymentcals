import type { Metadata } from "next";
import { getRegistryEntry } from "@paymentcalcs/calculator-registry";
import { PayCalculator } from "../../../../components/pay/pay-calculator";
import { FaqSection } from "../../../../components/seo/faq-section";
import { RelatedCalculators } from "../../../../components/seo/related-calculators";
import { RulesFreshness } from "../../../../components/rules-freshness";
import { CalculatorStructuredData } from "../../../../components/structured-data";
import { calculatorFaqs } from "../../../../lib/calculator-faqs";
const entry = getRegistryEntry("AU-PAY-005")!;

export const metadata: Metadata = {
  title: entry.seo.title,
  description: entry.seo.description,
  alternates: { canonical: "/au/pay-tax/salary-including-super-calculator" },
};

export default function Page() {
  return (
    <>
      <CalculatorStructuredData id="AU-PAY-005" />
      <PayCalculator variant={{ calculatorId: "AU-PAY-005", primaryMetric: "netPerCycle", primaryLabel: "Take-home pay", defaults: { includesSuper: true }, intro: "Enter a total remuneration package. The base salary is derived after super, including the maximum contribution base where it applies." }} />
      <RulesFreshness id="AU-PAY-005" />
      <FaqSection items={calculatorFaqs("AU-PAY-005")} />
      <RelatedCalculators id="AU-PAY-005" />
    </>
  );
}

