import type { Metadata } from "next";
import { getRegistryEntry } from "@paymentcalcs/calculator-registry";
import { DepositCalculator } from "../../../../components/breadth/property-tools";
import { FaqSection } from "../../../../components/seo/faq-section";
import { RelatedCalculators } from "../../../../components/seo/related-calculators";
import { RulesFreshness } from "../../../../components/rules-freshness";
import { CalculatorStructuredData } from "../../../../components/structured-data";
import { calculatorFaqs } from "../../../../lib/calculator-faqs";

const entry = getRegistryEntry("AU-HOME-019")!;

export const metadata: Metadata = {
  title: entry.seo.title,
  description: entry.seo.description,
  alternates: { canonical: "/au/property-mortgage/home-deposit-calculator" },
};

export default function Page() {
  return (
    <>
      <CalculatorStructuredData id="AU-HOME-019" />
      <DepositCalculator />
      <RulesFreshness id="AU-HOME-019" />
      <FaqSection items={calculatorFaqs("AU-HOME-019")} />
      <RelatedCalculators id="AU-HOME-019" />
    </>
  );
}
