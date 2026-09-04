import type { Metadata } from "next";
import { getRegistryEntry } from "@paymentcalcs/calculator-registry";
import { StampDutyCalculator } from "../../../../components/breadth/stamp-duty-calculator";
import { FaqSection } from "../../../../components/seo/faq-section";
import { RelatedCalculators } from "../../../../components/seo/related-calculators";
import { RulesFreshness } from "../../../../components/rules-freshness";
import { CalculatorStructuredData } from "../../../../components/structured-data";
import { calculatorFaqs } from "../../../../lib/calculator-faqs";

const entry = getRegistryEntry("AU-HOME-018")!;

export const metadata: Metadata = {
  title: entry.seo.title,
  description: entry.seo.description,
  alternates: { canonical: "/au/property-mortgage/property-buying-costs-calculator" },
};

export default function Page() {
  return (
    <>
      <CalculatorStructuredData id="AU-HOME-018" />
      <StampDutyCalculator variant="buying_costs" />
      <RulesFreshness id="AU-HOME-018" />
      <FaqSection items={calculatorFaqs("AU-HOME-018")} />
      <RelatedCalculators id="AU-HOME-018" />
    </>
  );
}
