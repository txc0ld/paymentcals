import type { Metadata } from "next";
import { getRegistryEntry } from "@paymentcalcs/calculator-registry";
import { CreditCardCalculator } from "../../../../components/breadth/credit-card-calculator";
import { FaqSection } from "../../../../components/seo/faq-section";
import { calculatorMetadata } from "../../../../lib/calculator-metadata";
import { RelatedCalculators } from "../../../../components/seo/related-calculators";
import { WorkedFigures } from "../../../../components/seo/worked-figures";
import { RulesFreshness } from "../../../../components/rules-freshness";
import { CalculatorStructuredData } from "../../../../components/structured-data";
import { calculatorFaqs } from "../../../../lib/calculator-faqs";

const entry = getRegistryEntry("AU-DEBT-012")!;

export const metadata: Metadata = calculatorMetadata(entry);

export default function Page() {
  return (
    <>
      <CalculatorStructuredData id="AU-DEBT-012" />
      <CreditCardCalculator />
      <WorkedFigures id="AU-DEBT-012" />
      <RulesFreshness id="AU-DEBT-012" />
      <FaqSection items={calculatorFaqs("AU-DEBT-012")} />
      <RelatedCalculators id="AU-DEBT-012" />
    </>
  );
}
