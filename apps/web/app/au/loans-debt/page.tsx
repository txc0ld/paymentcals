import type { Metadata } from "next";
import { CategoryDirectory } from "../../../components/calculator-directory";

export const metadata: Metadata = {
  title: { absolute: "Loan Calculators Australia: Personal, Car and Credit Card" },
  description:
    "Work out repayments on personal and car loans, with or without a balloon, and how long a credit card takes to clear. Every schedule reconciles each period.",
  alternates: { canonical: "/au/loans-debt" },
};

export default function Page() {
  return <CategoryDirectory category="loans-debt" />;
}
