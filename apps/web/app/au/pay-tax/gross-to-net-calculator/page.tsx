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
const entry = getRegistryEntry("AU-PAY-003")!;

export const metadata: Metadata = calculatorMetadata(entry);

export default function Page() {
  return (
    <>
      <CalculatorStructuredData id="AU-PAY-003" />
      <PayCalculator variant={{ calculatorId: "AU-PAY-003", primaryMetric: "netAnnual", primaryLabel: "Net annual income", intro: "Convert a gross salary to net at every pay frequency. The breakdown tab shows each conversion." }} />
      <WorkedFigures id="AU-PAY-003" />
      <RulesFreshness id="AU-PAY-003" />
      <FaqSection items={calculatorFaqs("AU-PAY-003")} />
      <RelatedCalculators id="AU-PAY-003" />
    </>
  );
}

