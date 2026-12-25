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
const entry = getRegistryEntry("AU-PAY-007")!;

export const metadata: Metadata = calculatorMetadata(entry);

export default function Page() {
  return (
    <>
      <CalculatorStructuredData id="AU-PAY-007" />
      <PayCalculator variant={{ calculatorId: "AU-PAY-007", primaryMetric: "impliedHourly", primaryLabel: "Implied hourly rate", simpleShowsHours: true, intro: "See what an annual salary works out to per hour for your hours and weeks worked." }} />
      <WorkedFigures id="AU-PAY-007" />
      <RulesFreshness id="AU-PAY-007" />
      <FaqSection items={calculatorFaqs("AU-PAY-007")} />
      <RelatedCalculators id="AU-PAY-007" />
    </>
  );
}

