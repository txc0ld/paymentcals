import { calculatorRegistry, routePath } from "@paymentcalcs/calculator-registry";

/** Non-calculator pages, in sitemap order. "" is the homepage. */
export const STATIC_PATHS = [
  "",
  "/calculators",
  "/au/pay-tax",
  "/au/property-mortgage",
  "/au/loans-debt",
  "/au/business",
  "/global/savings-investing",
  "/sources",
  "/changelog",
  "/about",
  "/contact",
  "/privacy",
  "/developers",
] as const;

/** Every indexable page path: the sitemap's URL set, minus the origin. */
export function allSitePaths(): string[] {
  return [
    ...STATIC_PATHS.map((path) => path || "/"),
    ...calculatorRegistry.flatMap((entry) => [routePath(entry), `/methodology/${entry.slug}`]),
  ];
}
