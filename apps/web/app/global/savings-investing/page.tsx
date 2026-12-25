import type { Metadata } from "next";
import { CategoryDirectory } from "../../../components/calculator-directory";

export const metadata: Metadata = {
  title: { absolute: "Savings Calculators: Compound Interest and Savings Goals" },
  description:
    "See how savings grow with compound interest and regular deposits, or the monthly amount needed to reach a goal by a date, with the exact formula shown.",
  alternates: { canonical: "/global/savings-investing" },
};

export default function Page() {
  return <CategoryDirectory category="savings-investing" />;
}
