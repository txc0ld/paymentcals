import type { Metadata } from "next";
import { CategoryDirectory } from "../../../components/calculator-directory";

export const metadata: Metadata = {
  title: { absolute: "Mortgage and Property Calculators Australia: Stamp Duty, LVR" },
  description:
    "Calculators for mortgage repayments, offsets, extra repayments, refinancing, stamp duty in every state, LVR, deposits and the full cost of buying a home.",
  alternates: { canonical: "/au/property-mortgage" },
};

export default function Page() {
  return <CategoryDirectory category="property-mortgage" />;
}
