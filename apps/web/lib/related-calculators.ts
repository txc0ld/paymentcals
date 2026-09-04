import { calculatorRegistry, getRegistryEntry, type RegistryEntry } from "@paymentcalcs/calculator-registry";

/**
 * Calculators to cross-link from a calculator page: the rest of its category
 * walked as a ring starting just after the page's own position (so every
 * sibling is linked from some page, and neighbours differ page to page),
 * topped up from other categories when the category is small. Registry-
 * driven so every calculator stays reachable from several others (crawl
 * paths + topical clustering), never a hand-maintained list.
 */
export function relatedCalculators(id: string, limit = 6): RegistryEntry[] {
  const entry = getRegistryEntry(id);
  if (!entry) return [];
  const category = calculatorRegistry.filter((candidate) => candidate.category === entry.category);
  const index = category.findIndex((candidate) => candidate.id === id);
  const siblings = [...category.slice(index + 1), ...category.slice(0, index)];
  const rest = calculatorRegistry.filter((candidate) => candidate.category !== entry.category);
  return [...siblings, ...rest].slice(0, limit);
}
