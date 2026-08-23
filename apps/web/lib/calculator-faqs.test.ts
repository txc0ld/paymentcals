import { calculatorRegistry } from "@paymentcalcs/calculator-registry";
import { describe, expect, it } from "vitest";
import { CALCULATOR_FAQS, calculatorFaqs } from "./calculator-faqs";

describe("calculator FAQ copy", () => {
  it("covers every calculator in the registry", () => {
    for (const entry of calculatorRegistry) {
      expect(calculatorFaqs(entry.id).length, entry.id).toBeGreaterThanOrEqual(3);
    }
  });

  it("has no orphan entries for calculators that no longer exist", () => {
    const ids = new Set(calculatorRegistry.map((entry) => entry.id));
    for (const id of Object.keys(CALCULATOR_FAQS)) {
      expect(ids.has(id), id).toBe(true);
    }
  });

  it("obeys the copy rules: no advice verbs, no malformed links", () => {
    for (const [id, items] of Object.entries(CALCULATOR_FAQS)) {
      for (const item of items) {
        const copy = `${item.question} ${item.answer}`;
        // §17.9-adjacent content rules for answer-engine surfaces.
        expect(copy, `${id}: ${item.question}`).not.toMatch(/\bwe recommend\b|\bbest for you\b/i);
        // Markdown links must be well-formed and site-relative or https.
        for (const match of item.answer.matchAll(/\]\(([^)]*)\)/g)) {
          expect(match[1], `${id}: ${item.question}`).toMatch(/^(\/|https:\/\/)/);
        }
        // No unmatched brackets left over from link syntax.
        const opens = (item.answer.match(/\[/g) ?? []).length;
        const closes = (item.answer.match(/\]/g) ?? []).length;
        expect(opens, `${id}: ${item.question}`).toBe(closes);
      }
    }
  });
});
