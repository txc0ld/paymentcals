import type { Metadata } from "next";
import { CategoryDirectory } from "../../../components/calculator-directory";

export const metadata: Metadata = {
  title: { absolute: "Business Calculators Australia: GST and Contractor Rates" },
  description:
    "Add, remove or split GST and turn a target income into a contractor day rate, with the GST rate from an official source and every step of the working shown.",
  alternates: { canonical: "/au/business" },
};

export default function Page() {
  return <CategoryDirectory category="business" />;
}
