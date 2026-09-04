import type { Metadata } from "next";
import { getRegistryEntry } from "@paymentcalcs/calculator-registry";
import { RefinanceCalculator } from "../../../../components/home/refinance-calculator";
import { FaqSection } from "../../../../components/seo/faq-section";
import { RelatedCalculators } from "../../../../components/seo/related-calculators";
import { RulesFreshness } from "../../../../components/rules-freshness";
import { CalculatorStructuredData } from "../../../../components/structured-data";
import { calculatorFaqs } from "../../../../lib/calculator-faqs";

const entry = getRegistryEntry("AU-HOME-012")!;

export const metadata: Metadata = {
  title: entry.seo.title,
  description: entry.seo.description,
  alternates: { canonical: "/au/property-mortgage/refinance-calculator" },
};

export default function Page() {
  return (
    <>
      <CalculatorStructuredData id="AU-HOME-012" />
      <RefinanceCalculator />
      <RulesFreshness id="AU-HOME-012" />
      <FaqSection items={calculatorFaqs("AU-HOME-012")} />
      <RelatedCalculators id="AU-HOME-012" />
    </>
  );
}
