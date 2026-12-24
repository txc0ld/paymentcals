import { describe, expect, it } from "vitest";
import { computePackHash, manifestKey } from "@paymentcalcs/rule-schema";
import {
  allRelocationPacks,
  crossCountryPack,
  destinationPacks,
  relocationIntegrityManifest,
} from "./index";

const evidenceNodes = (value: unknown, path = ""): Array<{ path: string; node: Record<string, unknown> }> => {
  if (Array.isArray(value)) return value.flatMap((item, index) => evidenceNodes(item, `${path}.${index}`));
  if (value === null || typeof value !== "object") return [];
  const node = value as Record<string, unknown>;
  const here = "confidence" in node && "sourceIds" in node ? [{ path, node }] : [];
  return [...here, ...Object.entries(node).flatMap(([key, child]) => evidenceNodes(child, `${path}.${key}`))];
};

describe("relocation packs", () => {
  it("stay in review until a person activates them", () => {
    for (const pack of allRelocationPacks) {
      if (pack.status === "active") {
        expect(pack.review.approvedBy, pack.rulePackId).toBeTruthy();
      } else {
        expect(pack.status, pack.rulePackId).toBe("in_review");
        expect(pack.verifiedAt, pack.rulePackId).toBeNull();
      }
    }
  });

  it("match the pinned integrity manifest", async () => {
    for (const pack of allRelocationPacks) {
      expect(relocationIntegrityManifest[manifestKey(pack)], pack.rulePackId).toBe(await computePackHash(pack));
    }
  });

  it("back every confirmed figure with a listed source, and explain the rest", () => {
    for (const pack of destinationPacks) {
      const known = new Set(pack.sources.map((source) => source.sourceId));
      for (const { path, node } of evidenceNodes(pack.rules)) {
        const ids = node.sourceIds as string[];
        for (const id of ids) expect(known.has(id), `${pack.rulePackId}${path}: ${id}`).toBe(true);
        if (node.confidence === "unverified") expect(node.note, `${pack.rulePackId}${path}`).toBeTruthy();
        else expect(ids.length, `${pack.rulePackId}${path}`).toBeGreaterThan(0);
      }
    }
  });

  it("have contiguous, open-ended brackets", () => {
    const walk = (value: unknown, path: string): void => {
      if (Array.isArray(value)) return value.forEach((item, index) => walk(item, `${path}.${index}`));
      if (value === null || typeof value !== "object") return;
      const node = value as Record<string, unknown>;
      if (Array.isArray(node.brackets) && node.brackets.length > 0) {
        const brackets = node.brackets as Array<{ over: string; upTo: string | null }>;
        brackets.forEach((bracket, index) => {
          expect(bracket.over, path).toBe(index === 0 ? "0" : brackets[index - 1]!.upTo);
        });
        expect(brackets.at(-1)!.upTo, path).toBeNull();
      }
      for (const [key, child] of Object.entries(node)) walk(child, `${path}.${key}`);
    };
    for (const pack of destinationPacks) walk(pack.rules, pack.rulePackId);
  });

  it("cover every destination with an exchange rate and a costs row", () => {
    const rates = new Set(crossCountryPack.rules.exchangeRates.perAud.map((row) => row.currency));
    const places = new Set(crossCountryPack.rules.places.map((row) => row.code));
    for (const { rules } of destinationPacks) {
      expect(rates.has(rules.currency), rules.code).toBe(true);
      expect(places.has(rules.code), rules.code).toBe(true);
      for (const route of rules.routes) {
        for (const money of [route.minimumCapital, route.governmentFees, route.minimumAnnualIncome]) {
          if (money) expect(rates.has(money.currency), `${rules.code} ${route.id} ${money.currency}`).toBe(true);
        }
      }
    }
  });

  it("carries unique codes and no em dashes in copy", () => {
    const codes = destinationPacks.map((pack) => pack.rules.code);
    expect(new Set(codes).size).toBe(codes.length);
    expect(codes).toHaveLength(32);
    expect(JSON.stringify(destinationPacks)).not.toContain("—");
  });
});
