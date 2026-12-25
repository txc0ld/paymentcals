import { describe, expect, it } from "vitest";
import { calculatorRegistry } from "@paymentcalcs/calculator-registry";
import { allAuRulePacks } from "@paymentcalcs/rules-au";
import { WORKED_FIGURE_IDS, wholeDollars, workedFigures } from "./worked-figures";

const row = async (id: string, first: string, table = 0) =>
  (await workedFigures(id))[table]?.rows.find((cells) => cells[0] === first);

describe("workedFigures", () => {
  it("gives every calculator at least one complete table", async () => {
    // New calculators join WORKED_FIGURE_IDS when their figures are written.
    expect(calculatorRegistry.map((entry) => entry.id)).toEqual(expect.arrayContaining([...WORKED_FIGURE_IDS]));
    for (const id of WORKED_FIGURE_IDS) {
      const tables = await workedFigures(id);
      expect(tables.length, id).toBeGreaterThan(0);
      for (const table of tables) {
        expect(table.heading, id).toMatch(/\?$/);
        expect(table.answer, id).toMatch(/\d/);
        expect(table.rows.length, id).toBeGreaterThan(2);
        for (const cells of table.rows) {
          expect(cells.length, `${id} ${cells[0]}`).toBe(table.columns.length);
          for (const cell of cells) expect(cell, id).not.toMatch(/NaN|undefined|null|Infinity/);
        }
        // §17.9: general information phrasing, and no dash asides (D-029).
        const copy = [table.heading, table.answer, table.basis, ...table.columns].join(" ");
        expect(copy, id).not.toMatch(/—|\bshould\b|recommend|best for you/i);
      }
    }
  });

  it("never repeats a heading across pages, so they do not compete for one query", async () => {
    const headings = (await Promise.all(WORKED_FIGURE_IDS.map(workedFigures))).flat().map((table) => table.heading);
    expect(new Set(headings).size).toBe(headings.length);
  });

  it("cites a source wherever a figure depends on a rule pack", async () => {
    for (const entry of calculatorRegistry) {
      if (!WORKED_FIGURE_IDS.includes(entry.id) || !/PAY|BIZ|HOME-01[78]/.test(entry.id)) continue;
      for (const table of await workedFigures(entry.id)) expect(table.sources.length, entry.id).toBeGreaterThan(0);
    }
  });

  // Hand-worked from the published 2026-27 schedules, independent of the engines.
  it("matches hand-worked figures", async () => {
    // $4,020 + 30% × $55,000 = $20,520; 2% Medicare = $2,000.
    expect(await row("AU-PAY-001", "$100,000")).toEqual(["$100,000", "$20,520", "$2,000", "$77,480", "$12,000"]);
    // 15% × ($80,000 − $69,528) = $1,570.80.
    expect((await row("AU-PAY-013", "$80,000"))?.[1]).toBe("$1,571");
    // Victoria above $130,000: $2,870 + 6% × $670,000.
    expect((await row("AU-HOME-017", "Victoria"))?.[3]).toBe("$43,070");
    expect((await row("AU-BIZ-001", "$100"))?.slice(1)).toEqual(["$10.00", "$110.00", "$9.09", "$90.91"]);
    // Annuity formula: 600,000 × i / (1 − (1 + i)^−360), i = 0.065 / 12.
    const i = 0.065 / 12;
    expect((await row("AU-HOME-001", "$600,000"))?.[2]).toBe(wholeDollars((600_000 * i) / (1 - (1 + i) ** -360)));
  });

  it("removes statutory tables when a pack is not active, and never shows draft figures", async () => {
    const packs = allAuRulePacks.filter((pack) => ["income-tax", "stamp-duty", "gst"].includes(pack.domain));
    const before = packs.map((pack) => pack.status);
    for (const pack of packs) pack.status = "in_review";
    try {
      for (const id of ["AU-PAY-001", "AU-PAY-014", "AU-HOME-017", "AU-HOME-018", "AU-BIZ-001", "AU-BIZ-006"]) {
        expect(await workedFigures(id), id).toEqual([]);
      }
      // Pages with no statutory input are unaffected.
      expect(await workedFigures("AU-HOME-001")).toHaveLength(1);
    } finally {
      packs.forEach((pack, index) => (pack.status = before[index]!));
    }
  });

  it("returns nothing for an unknown calculator", async () => {
    expect(await workedFigures("AU-NOPE-001")).toEqual([]);
  });
});
