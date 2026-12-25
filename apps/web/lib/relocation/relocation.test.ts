import { afterEach, describe, expect, it, vi } from "vitest";
import { allRelocationPacks, destinationPacks } from "@paymentcalcs/rules-relocation";
import { calculatorFaqs } from "../calculator-faqs";
import * as copy from "./copy";
import { InputInvalid, RulesUnavailable, runJob } from "./compute";
import type { JobKind, JobRequest, JobResponse } from "./protocol";
import { changesFromProfile, currentStrategy, parseState, profileState, stateFromChanges, withStrategy, STRATEGY_IDS } from "./state";
import { RelocationClient } from "./use-job";

const AS_OF = "2026-12";

function request<K extends JobKind>(kind: K, over: Partial<JobRequest> = {}): JobRequest & { kind: K } {
  return { protocol: "pc-relocation-v1", id: 1, kind, state: profileState("investor"), asOf: AS_OF, allowDraftRules: true, ...over } as JobRequest & { kind: K };
}

/** Every string inside a value, with functions skipped. */
function strings(value: unknown, path = ""): Array<[string, string]> {
  if (typeof value === "string") return [[path, value]];
  if (Array.isArray(value)) return value.flatMap((entry, index) => strings(entry, `${path}.${index}`));
  if (value && typeof value === "object") return Object.entries(value).flatMap(([key, entry]) => strings(entry, `${path}.${key}`));
  return [];
}

describe("form state", () => {
  it("shares only what differs from the chosen profile, and restores it exactly", () => {
    const state = { ...withStrategy(profileState("professional"), "return-pay"), destination: "gb", homeValue: "2,100,000" };
    const changes = changesFromProfile(state);
    expect(changes).toMatchObject({ profile: "professional", destination: "gb", homeValue: "2,100,000" });
    expect(changes).not.toHaveProperty("cash");
    expect(stateFromChanges(JSON.parse(JSON.stringify(changes)))).toEqual(state);
  });

  it("ignores unknown or wrongly typed entries in a shared link", () => {
    const base = profileState("investor");
    expect(stateFromChanges({ profile: "investor", homeValue: 5, includeLiving: "yes", nonsense: "x", __proto__: { cash: "1" } })).toEqual(base);
  });

  it("switches between the four plans and recognises each one", () => {
    for (const id of STRATEGY_IDS) expect(currentStrategy(withStrategy(profileState("investor"), id))).toBe(id);
  });

  it("names the field that holds an entry it cannot read", () => {
    const parsed = parseState({ ...profileState("investor"), homeValue: "abc" }, AS_OF, "any");
    expect(parsed.ok).toBe(false);
    if (!parsed.ok) expect(Object.keys(parsed.errors)).toEqual(["homeValue"]);
  });
});

describe("jobs", () => {
  it("returns parts that add up to the headline", async () => {
    const { result, strategies, draft } = await runJob(request("main"));
    const total = Object.values(result.components).reduce((sum, value) => sum + BigInt(value), 0n);
    // Each part is rounded to whole dollars for display.
    expect(Math.abs(Number(total - BigInt(result.net)))).toBeLessThanOrEqual(Object.keys(result.components).length);
    expect(result.years).toHaveLength(10);
    expect(strategies.map((row) => row.id)).toEqual([...STRATEGY_IDS]);
    expect(draft).toBe(true);
  });

  it("stays unavailable while the rules await sign-off and drafts are off", async () => {
    await expect(runJob(request("main", { allowDraftRules: false }))).rejects.toBeInstanceOf(RulesUnavailable);
  });

  it("rejects an entry it cannot read", async () => {
    const state = { ...profileState("investor"), cash: "-" };
    await expect(runJob(request("main", { state }))).rejects.toBeInstanceOf(InputInvalid);
  });

  it("gives every destination a row in the comparison, with the chosen place matching the main result", async () => {
    const [main, rows] = await Promise.all([runJob(request("main")), runJob(request("compare"))]);
    expect(rows.map((row) => row.code).sort()).toEqual(main.destinations.map((entry) => entry.code).sort());
    expect(rows.find((row) => row.code === "sg")?.net).toBe(main.result.net);
  }, 30_000);
});

describe("worker client", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("finishes the job on the page when the worker cannot load", async () => {
    class BrokenWorker {
      onerror: (() => void) | null = null;
      postMessage(): void {
        setTimeout(() => this.onerror?.(), 0);
      }
      terminate(): void {}
    }
    vi.stubGlobal("Worker", BrokenWorker);
    const client = new RelocationClient();
    const job = { kind: "main", state: profileState("investor"), asOf: AS_OF } as const;
    const answer = () => new Promise<JobResponse>((done) => client.run(job, done));
    const [first, second] = [await answer(), await answer()];
    // Drafts are off in tests, so an answer from the page reports missing rules.
    for (const response of [first, second]) expect(response).toMatchObject({ kind: "main", ok: false, reason: "rules" });
    client.stop();
  });
});

describe("copy", () => {
  // CLAUDE.md: no advice wording and no em dashes in anything a visitor reads.
  const BANNED = /\bshould\b|we recommend|best for you|guarantee|—|–/i;

  it("keeps advice wording and dashes out of the page and the rule packs", () => {
    const packs = allRelocationPacks.map((pack) => [pack.rulePackId, pack.rules] as const);
    const found = [...strings(copy, "copy"), ...packs.flatMap(([id, rules]) => strings(rules, id))].filter(([, text]) => BANNED.test(text));
    expect(found).toEqual([]);
  });

  it("names every destination in the page's common questions", () => {
    const answer = calculatorFaqs("AU-PAY-017").find((item) => item.question.startsWith("Which countries"))!.answer;
    for (const { rules } of destinationPacks) expect(answer).toContain(rules.name.replace(/^United States: /, "").replace(/^The /, ""));
    expect(answer).toContain(`${destinationPacks.length} places`);
  });

  it("keeps internal field names out of notes a visitor can read", () => {
    const found = allRelocationPacks
      .flatMap((pack) => strings(pack.rules, pack.rulePackId))
      .filter(([path]) => /\.(note|summary|basis)$|notModelled|watchOuts/.test(path))
      .filter(([, text]) => /\b[a-z]+[A-Z][a-z]+\b|\bnull\b|\bschema\b|budget ran out/.test(text));
    expect(found).toEqual([]);
  });
});
