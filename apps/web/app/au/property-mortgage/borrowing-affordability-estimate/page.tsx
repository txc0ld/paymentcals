import type { Metadata } from "next";
import { getRegistryEntry } from "@paymentcalcs/calculator-registry";
import { AffordabilityEstimate } from "../../../../components/breadth/property-tools";
import { FaqSection } from "../../../../components/seo/faq-section";
import { calculatorMetadata } from "../../../../lib/calculator-metadata";
import { RelatedCalculators } from "../../../../components/seo/related-calculators";
import { WorkedFigures } from "../../../../components/seo/worked-figures";
import { RulesFreshness } from "../../../../components/rules-freshness";
import { CalculatorStructuredData } from "../../../../components/structured-data";
import { calculatorFaqs } from "../../../../lib/calculator-faqs";

const entry = getRegistryEntry("AU-HOME-022")!;

export const metadata: Metadata = calculatorMetadata(entry);

export default function Page() {
  return (
    <>
      <CalculatorStructuredData id="AU-HOME-022" />
      <AffordabilityEstimate />
      <WorkedFigures id="AU-HOME-022" />
      <RulesFreshness id="AU-HOME-022" />
      <FaqSection items={calculatorFaqs("AU-HOME-022")} />
      <RelatedCalculators id="AU-HOME-022" />
    </>
  );
}
