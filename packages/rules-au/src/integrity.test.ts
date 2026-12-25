import { describe, expect, it } from "vitest";
import { computePackHash, manifestKey, resolveRulePack } from "@paymentcalcs/rule-schema";
import {
  allAuRulePacks,
  auIntegrityManifest,
  gstPack,
  incomeTax2627ForeignPack,
  sapto2627Pack,
  type IncomeTaxRules,
  type SaptoRules,
} from "./index";

describe("pack governance invariants", () => {
  /* Owner approved activation on 2026-08-21 (PROGRESS.md D-016, extended by
   * the get-everything-working directive). The invariant: a pack may only be
   * active with an approval record, and an active duty pack must carry at
   * least one populated rule shape. Null SUB-tables inside otherwise-sourced
   * packs are allowed — the engines fail closed on those specific paths
   * (e.g. FY2026-27 low-income Medicare thresholds, unpublished by the ATO).
   * A superseded pack keeps the approval record it ran under. */
  it("active packs carry an approval record and at least one populated rule shape", () => {
    for (const pack of allAuRulePacks) {
      if (pack.status === "active") {
        expect(pack.review.approvedBy, pack.rulePackId).toBeTruthy();
        expect(pack.review.approvedAt, pack.rulePackId).toBeTruthy();
        if (pack.domain === "stamp-duty") {
          const rules = pack.rules as { general: unknown; generalPercent?: unknown; generalFormula?: unknown };
          expect(
            rules.general !== null || rules.generalPercent != null || rules.generalFormula != null,
            pack.rulePackId,
          ).toBe(true);
        }
      } else if (pack.status === "superseded") {
        expect(pack.review.approvedBy, pack.rulePackId).toBeTruthy();
      } else {
        expect(pack.status).toBe("in_review");
        expect(pack.review.approvedBy).toBeNull();
        expect(pack.verifiedAt).toBeNull();
      }
    }
  });

  /* Two active packs over the same dates would leave the choice to array order,
   * so activating a new version means superseding the one it replaces. */
  it("no two active packs cover the same scope on the same day", () => {
    const active = allAuRulePacks.filter((pack) => pack.status === "active");
    for (const [i, a] of active.entries()) {
      for (const b of active.slice(i + 1)) {
        if (a.domain !== b.domain || a.jurisdiction !== b.jurisdiction || a.subdivision !== b.subdivision) continue;
        const overlaps =
          a.effectiveFrom <= (b.effectiveTo ?? "9999-12-31") && b.effectiveFrom <= (a.effectiveTo ?? "9999-12-31");
        expect(overlaps, `${manifestKey(a)} and ${manifestKey(b)}`).toBe(false);
      }
    }
  });

  it("every pack cites at least one source with retrievedAt", () => {
    for (const pack of allAuRulePacks) {
      expect(pack.sources.length).toBeGreaterThan(0);
      for (const source of pack.sources) expect(source.retrievedAt).toBeTruthy();
    }
  });

  it("integrity manifest matches the library's canonical hash (script/lib cross-check)", async () => {
    for (const pack of allAuRulePacks) {
      expect(auIntegrityManifest[manifestKey(pack)]).toBe(await computePackHash(pack));
    }
  });
});

describe("fail-closed resolution", () => {
  const query = {
    domain: "gst",
    jurisdiction: "AU",
    valuationDate: "2026-08-20",
  } as const;

  it("runs an owner-approved active pack in production mode, not flagged draft", async () => {
    const outcome = await resolveRulePack(allAuRulePacks, auIntegrityManifest, query);
    expect(outcome.ok).toBe(true);
    if (outcome.ok) {
      expect(outcome.draft).toBe(false);
      expect(outcome.pack.rulePackId).toBe("au-gst-standard");
      expect(outcome.manifestRef.integritySha256).toMatch(/^[0-9a-f]{64}$/);
    }
  });

  /* Every shipped pack is now active, so a synthetic in_review pack (a clone
   * of the GST pack with its status reverted) exercises the fail-closed path.
   * Its hash is computed live so integrity passes and only status gates it. */
  const inReviewQuery = {
    domain: "synthetic-review",
    jurisdiction: "AU",
    valuationDate: "2026-08-20",
  } as const;
  async function syntheticInReview() {
    const pack = { ...gstPack, rulePackId: "au-synthetic-review", domain: "synthetic-review", status: "in_review" as const };
    const manifest = { ...auIntegrityManifest, [manifestKey(pack)]: await computePackHash(pack) };
    return { pack, manifest };
  }

  it("refuses to run an in_review pack in production mode (PC-RULE-0002)", async () => {
    const { pack, manifest } = await syntheticInReview();
    const outcome = await resolveRulePack([...allAuRulePacks, pack], manifest, inReviewQuery);
    expect(outcome).toMatchObject({ ok: false, code: "PC-RULE-0002" });
  });

  it("runs an in_review pack only under allowDraftRules, flagged as draft", async () => {
    const { pack, manifest } = await syntheticInReview();
    const outcome = await resolveRulePack([...allAuRulePacks, pack], manifest, {
      ...inReviewQuery,
      allowDraftRules: true,
    });
    expect(outcome.ok).toBe(true);
    if (outcome.ok) {
      expect(outcome.draft).toBe(true);
      expect(outcome.pack.rulePackId).toBe("au-synthetic-review");
    }
  });

  it("fails closed on a tampered pack (PC-RULE-0003)", async () => {
    const tampered = { ...gstPack, rules: { standardRate: "0.15" } };
    const outcome = await resolveRulePack([tampered], auIntegrityManifest, {
      ...query,
      allowDraftRules: true,
    });
    expect(outcome).toMatchObject({ ok: false, code: "PC-RULE-0003" });
  });

  it("fails closed when no pack covers the domain or date (PC-RULE-0001)", async () => {
    const missingDomain = await resolveRulePack(allAuRulePacks, auIntegrityManifest, {
      ...query,
      domain: "land-tax",
      allowDraftRules: true,
    });
    expect(missingDomain).toMatchObject({ ok: false, code: "PC-RULE-0001" });

    const beforeCommencement = await resolveRulePack(allAuRulePacks, auIntegrityManifest, {
      ...query,
      valuationDate: "1999-01-01",
      allowDraftRules: true,
    });
    expect(beforeCommencement).toMatchObject({ ok: false, code: "PC-RULE-0001" });
  });
});

/* The December 2026 rates check: new values wait in review beside, or after,
 * the packs production runs today. These cases hold before and after the owner
 * activates them, except where a case says otherwise. */
describe("FY2026-27 rates check (December 2026)", () => {
  const on = (domain: string, valuationDate: string) => ({ domain, jurisdiction: "AU", valuationDate });

  it("keeps the 2025-26 SAPTO thresholds inside 2025-26", async () => {
    const outcome = await resolveRulePack(allAuRulePacks, auIntegrityManifest, on("sapto", "2025-10-01"));
    expect(outcome.ok).toBe(true);
    if (outcome.ok) expect((outcome.pack.rules as SaptoRules).financialYear).toBe("2025-26");
  });

  it("never runs 2025-26 SAPTO thresholds for 2026-27", async () => {
    const outcome = await resolveRulePack(allAuRulePacks, auIntegrityManifest, on("sapto", "2026-10-01"));
    if (sapto2627Pack.status === "active") {
      expect(outcome.ok && (outcome.pack.rules as SaptoRules).financialYear).toBe("2026-27");
    } else {
      expect(outcome).toMatchObject({ ok: false, code: "PC-RULE-0002" });
    }
  });

  it("2026-27 SAPTO cut-outs equal shade-out + max offset / shade-out rate", () => {
    const { statuses, shadeOutRatePerDollar } = sapto2627Pack.rules;
    for (const row of statuses) {
      expect(Number(row.shadingOutThreshold) + Number(row.maxOffset) / Number(shadeOutRatePerDollar), row.status).toBe(
        Number(row.cutOutThreshold),
      );
    }
  });

  it("keeps an active FY2026-27 resident pack while the foreign-resident version is in review", async () => {
    const outcome = await resolveRulePack(allAuRulePacks, auIntegrityManifest, on("income-tax", "2026-10-01"));
    expect(outcome.ok).toBe(true);
    if (outcome.ok) {
      expect(outcome.draft).toBe(false);
      expect((outcome.pack.rules as IncomeTaxRules).resident).toEqual(incomeTax2627ForeignPack.rules.resident);
    }
  });
});
