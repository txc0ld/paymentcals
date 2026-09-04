import type { Metadata } from "next";
import { getRegistryEntry } from "@paymentcalcs/calculator-registry";
import { AffordabilityEstimate } from "../../../../components/breadth/property-tools";
import { FaqSection } from "../../../../components/seo/faq-section";
import { RelatedCalculators } from "../../../../components/seo/related-calculators";
import { RulesFreshness } from "../../../../components/rules-freshness";
import { CalculatorStructuredData } from "../../../../components/structured-data";
import { calculatorFaqs } from "../../../../lib/calculator-faqs";

const entry = getRegistryEntry("AU-HOME-022")!;

export const metadata: Metadata = {
  title: entry.seo.title,
  description: entry.seo.description,
  alternates: { canonical: "/au/property-mortgage/borrowing-affordability-estimate" },
};

export default function Page() {
  return (
    <>
      <CalculatorStructuredData id="AU-HOME-022" />
      <AffordabilityEstimate />
      <RulesFreshness id="AU-HOME-022" />
      <FaqSection items={calculatorFaqs("AU-HOME-022")} />
      <RelatedCalculators id="AU-HOME-022" />
    </>
  );
}
