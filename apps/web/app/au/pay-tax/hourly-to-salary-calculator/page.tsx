import type { Metadata } from "next";
import { getRegistryEntry } from "@paymentcalcs/calculator-registry";
import { PayCalculator } from "../../../../components/pay/pay-calculator";
import { FaqSection } from "../../../../components/seo/faq-section";
import { RelatedCalculators } from "../../../../components/seo/related-calculators";
import { RulesFreshness } from "../../../../components/rules-freshness";
import { CalculatorStructuredData } from "../../../../components/structured-data";
import { calculatorFaqs } from "../../../../lib/calculator-faqs";
const entry = getRegistryEntry("AU-PAY-006")!;

export const metadata: Metadata = {
  title: entry.seo.title,
  description: entry.seo.description,
  alternates: { canonical: "/au/pay-tax/hourly-to-salary-calculator" },
};

export default function Page() {
  return (
    <>
      <CalculatorStructuredData id="AU-PAY-006" />
      <PayCalculator variant={{ calculatorId: "AU-PAY-006", primaryMetric: "annualBase", primaryLabel: "Annual base salary", defaults: { frequency: "hourly" }, simpleShowsHours: true, intro: "Turn an hourly rate into an annual salary and take-home pay for your working pattern." }} />
      <RulesFreshness id="AU-PAY-006" />
      <FaqSection items={calculatorFaqs("AU-PAY-006")} />
      <RelatedCalculators id="AU-PAY-006" />
    </>
  );
}

