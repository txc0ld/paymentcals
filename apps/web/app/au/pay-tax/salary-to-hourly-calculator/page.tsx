import type { Metadata } from "next";
import { getRegistryEntry } from "@paymentcalcs/calculator-registry";
import { PayCalculator } from "../../../../components/pay/pay-calculator";
import { FaqSection } from "../../../../components/seo/faq-section";
import { RelatedCalculators } from "../../../../components/seo/related-calculators";
import { RulesFreshness } from "../../../../components/rules-freshness";
import { CalculatorStructuredData } from "../../../../components/structured-data";
import { calculatorFaqs } from "../../../../lib/calculator-faqs";
const entry = getRegistryEntry("AU-PAY-007")!;

export const metadata: Metadata = {
  title: entry.seo.title,
  description: entry.seo.description,
  alternates: { canonical: "/au/pay-tax/salary-to-hourly-calculator" },
};

export default function Page() {
  return (
    <>
      <CalculatorStructuredData id="AU-PAY-007" />
      <PayCalculator variant={{ calculatorId: "AU-PAY-007", primaryMetric: "impliedHourly", primaryLabel: "Implied hourly rate", simpleShowsHours: true, intro: "See what an annual salary works out to per hour for your hours and weeks worked." }} />
      <RulesFreshness id="AU-PAY-007" />
      <FaqSection items={calculatorFaqs("AU-PAY-007")} />
      <RelatedCalculators id="AU-PAY-007" />
    </>
  );
}

