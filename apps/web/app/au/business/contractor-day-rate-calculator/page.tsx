import type { Metadata } from "next";
import { getRegistryEntry } from "@paymentcalcs/calculator-registry";
import { ContractorCalculator } from "../../../../components/breadth/contractor-calculator";
import { FaqSection } from "../../../../components/seo/faq-section";
import { RelatedCalculators } from "../../../../components/seo/related-calculators";
import { RulesFreshness } from "../../../../components/rules-freshness";
import { CalculatorStructuredData } from "../../../../components/structured-data";
import { calculatorFaqs } from "../../../../lib/calculator-faqs";

const entry = getRegistryEntry("AU-BIZ-006")!;

export const metadata: Metadata = {
  title: entry.seo.title,
  description: entry.seo.description,
  alternates: { canonical: "/au/business/contractor-day-rate-calculator" },
};

export default function Page() {
  return (
    <>
      <CalculatorStructuredData id="AU-BIZ-006" />
      <ContractorCalculator />
      <RulesFreshness id="AU-BIZ-006" />
      <FaqSection items={calculatorFaqs("AU-BIZ-006")} />
      <RelatedCalculators id="AU-BIZ-006" />
    </>
  );
}
