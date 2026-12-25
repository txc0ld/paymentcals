import type { Metadata } from "next";
import { getRegistryEntry } from "@paymentcalcs/calculator-registry";
import { ContractorCalculator } from "../../../../components/breadth/contractor-calculator";
import { FaqSection } from "../../../../components/seo/faq-section";
import { calculatorMetadata } from "../../../../lib/calculator-metadata";
import { RelatedCalculators } from "../../../../components/seo/related-calculators";
import { WorkedFigures } from "../../../../components/seo/worked-figures";
import { RulesFreshness } from "../../../../components/rules-freshness";
import { CalculatorStructuredData } from "../../../../components/structured-data";
import { calculatorFaqs } from "../../../../lib/calculator-faqs";

const entry = getRegistryEntry("AU-BIZ-006")!;

export const metadata: Metadata = calculatorMetadata(entry);

export default function Page() {
  return (
    <>
      <CalculatorStructuredData id="AU-BIZ-006" />
      <ContractorCalculator />
      <WorkedFigures id="AU-BIZ-006" />
      <RulesFreshness id="AU-BIZ-006" />
      <FaqSection items={calculatorFaqs("AU-BIZ-006")} />
      <RelatedCalculators id="AU-BIZ-006" />
    </>
  );
}
