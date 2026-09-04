import type { Metadata } from "next";
import { getRegistryEntry } from "@paymentcalcs/calculator-registry";
import { MortgageSimulator } from "../../../../components/home/mortgage-simulator";
import { FaqSection } from "../../../../components/seo/faq-section";
import { RelatedCalculators } from "../../../../components/seo/related-calculators";
import { RulesFreshness } from "../../../../components/rules-freshness";
import { CalculatorStructuredData } from "../../../../components/structured-data";
import { calculatorFaqs } from "../../../../lib/calculator-faqs";

const entry = getRegistryEntry("AU-HOME-002")!;

export const metadata: Metadata = {
  title: entry.seo.title,
  description: entry.seo.description,
  alternates: { canonical: "/au/property-mortgage/mortgage-simulator" },
};

export default function Page() {
  return (
    <>
      <CalculatorStructuredData id="AU-HOME-002" />
      <MortgageSimulator />
      <RulesFreshness id="AU-HOME-002" />
      <FaqSection items={calculatorFaqs("AU-HOME-002")} />
      <RelatedCalculators id="AU-HOME-002" />
    </>
  );
}
