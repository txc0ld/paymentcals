import type { Metadata } from "next";
import { getRegistryEntry } from "@paymentcalcs/calculator-registry";
import { GstCalculator } from "../../../../components/gst/gst-calculator";
import { FaqSection } from "../../../../components/seo/faq-section";
import { RelatedCalculators } from "../../../../components/seo/related-calculators";
import { RulesFreshness } from "../../../../components/rules-freshness";
import { CalculatorStructuredData } from "../../../../components/structured-data";
import { calculatorFaqs } from "../../../../lib/calculator-faqs";

const entry = getRegistryEntry("AU-BIZ-001")!;

export const metadata: Metadata = {
  title: entry.seo.title,
  description: entry.seo.description,
  alternates: { canonical: "/au/business/gst-calculator" },
};

export default function GstCalculatorPage() {
  return (
    <>
      <CalculatorStructuredData id="AU-BIZ-001" />
      <GstCalculator />
      <RulesFreshness id="AU-BIZ-001" />
      <FaqSection items={calculatorFaqs("AU-BIZ-001")} />
      <RelatedCalculators id="AU-BIZ-001" />
    </>
  );
}
