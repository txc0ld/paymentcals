import type { Metadata } from "next";
import { getRegistryEntry } from "@paymentcalcs/calculator-registry";
import { LeavingAustraliaCalculator } from "../../../../components/relocation/leaving-australia-calculator";
import { FaqSection } from "../../../../components/seo/faq-section";
import { calculatorMetadata } from "../../../../lib/calculator-metadata";
import { RelatedCalculators } from "../../../../components/seo/related-calculators";
import { RulesFreshness } from "../../../../components/rules-freshness";
import { CalculatorStructuredData } from "../../../../components/structured-data";
import { calculatorFaqs } from "../../../../lib/calculator-faqs";
import { relocationRulesLive } from "../../../../lib/relocation/rules-live";

const entry = getRegistryEntry("AU-PAY-017")!;

export const metadata: Metadata = {
  ...calculatorMetadata(entry),
  ...(relocationRulesLive ? {} : { robots: { index: false, follow: true } }),
};

export default function Page() {
  return (
    <>
      <CalculatorStructuredData id="AU-PAY-017" />
      <LeavingAustraliaCalculator />
      <RulesFreshness id="AU-PAY-017" />
      <FaqSection items={calculatorFaqs("AU-PAY-017")} />
      <RelatedCalculators id="AU-PAY-017" />
    </>
  );
}

