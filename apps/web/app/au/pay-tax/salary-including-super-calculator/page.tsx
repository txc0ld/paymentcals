import type { Metadata } from "next";
import { getRegistryEntry } from "@paymentcalcs/calculator-registry";
import { PayCalculator } from "../../../../components/pay/pay-calculator";
import { FaqSection } from "../../../../components/seo/faq-section";
import { calculatorMetadata } from "../../../../lib/calculator-metadata";
import { RelatedCalculators } from "../../../../components/seo/related-calculators";
import { WorkedFigures } from "../../../../components/seo/worked-figures";
import { RulesFreshness } from "../../../../components/rules-freshness";
import { CalculatorStructuredData } from "../../../../components/structured-data";
import { calculatorFaqs } from "../../../../lib/calculator-faqs";
const entry = getRegistryEntry("AU-PAY-005")!;

export const metadata: Metadata = calculatorMetadata(entry);

export default function Page() {
  return (
    <>
      <CalculatorStructuredData id="AU-PAY-005" />
      <PayCalculator variant={{ calculatorId: "AU-PAY-005", primaryMetric: "netPerCycle", primaryLabel: "Take-home pay", defaults: { includesSuper: true }, intro: "Enter a total remuneration package. The base salary is derived after super, including the maximum contribution base where it applies." }} />
      <WorkedFigures id="AU-PAY-005" />
      <RulesFreshness id="AU-PAY-005" />
      <FaqSection items={calculatorFaqs("AU-PAY-005")} />
      <RelatedCalculators id="AU-PAY-005" />
    </>
  );
}

