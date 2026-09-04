import { calculatorRegistry } from "@paymentcalcs/calculator-registry";
import { describe, expect, it } from "vitest";
import { relatedCalculators } from "./related-calculators";

describe("relatedCalculators", () => {
  it("links every calculator to other calculators, never to itself", () => {
    for (const entry of calculatorRegistry) {
      const related = relatedCalculators(entry.id);
      expect(related.length, entry.id).toBeGreaterThanOrEqual(3);
      expect(related.length, entry.id).toBeLessThanOrEqual(6);
      expect(related.map((candidate) => candidate.id), entry.id).not.toContain(entry.id);
      expect(new Set(related.map((candidate) => candidate.id)).size).toBe(related.length);
    }
  });

  it("prefers the calculator's own category and tops up from others", () => {
    const savings = calculatorRegistry.filter((entry) => entry.category === "savings-investing");
    const related = relatedCalculators(savings[0]!.id);
    expect(related[0]?.category).toBe("savings-investing");
    expect(related.some((entry) => entry.category !== "savings-investing")).toBe(true);
  });

  it("makes every calculator reachable from at least one other calculator page", () => {
    const reachable = new Set<string>();
    for (const entry of calculatorRegistry) {
      for (const related of relatedCalculators(entry.id)) reachable.add(related.id);
    }
    for (const entry of calculatorRegistry) expect(reachable.has(entry.id), entry.id).toBe(true);
  });

  it("returns nothing for unknown ids", () => {
    expect(relatedCalculators("AU-NOPE-999")).toEqual([]);
  });
});
