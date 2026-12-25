import type { Metadata } from "next";
import { getRegistryEntry } from "@paymentcalcs/calculator-registry";
import { WithholdingCalculator } from "../../../../components/pay/withholding-calculator";
import { FaqSection } from "../../../../components/seo/faq-section";
import { calculatorMetadata } from "../../../../lib/calculator-metadata";
import { RelatedCalculators } from "../../../../components/seo/related-calculators";
import { WorkedFigures } from "../../../../components/seo/worked-figures";
import { RulesFreshness } from "../../../../components/rules-freshness";
import { CalculatorStructuredData } from "../../../../components/structured-data";
import { calculatorFaqs } from "../../../../lib/calculator-faqs";
const entry = getRegistryEntry("AU-PAY-011")!;

export const metadata: Metadata = calculatorMetadata(entry);

export default function Page() {
  return (
    <>
      <CalculatorStructuredData id="AU-PAY-011" />
      <WithholdingCalculator />
      <WorkedFigures id="AU-PAY-011" />
      <RulesFreshness id="AU-PAY-011" />
      <FaqSection items={calculatorFaqs("AU-PAY-011")} />
      <RelatedCalculators id="AU-PAY-011" />
    </>
  );
}

