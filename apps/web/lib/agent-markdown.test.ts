import { describe, expect, it } from "vitest";
import { calculatorRegistry, routePath } from "@paymentcalcs/calculator-registry";
import { notFoundMarkdown, renderMarkdownForPath } from "./agent-markdown";
import { CONTENT_PAGES } from "./site-content";
import { WORKED_FIGURE_IDS } from "./worked-figures";

describe("renderMarkdownForPath", () => {
  it("renders the homepage with a single H1 and site links", async () => {
    const markdown = await renderMarkdownForPath("/");
    expect(markdown).not.toBeNull();
    expect(markdown).toMatch(/^# PaymentCalcs/);
    expect(markdown).toContain("/llms.txt");
    expect(markdown).toContain("/calculators");
    expect(markdown).toContain("not financial advice");
  });

  it("lists every calculator on the index page", async () => {
    const markdown = await renderMarkdownForPath("/calculators");
    expect(markdown).not.toBeNull();
    for (const entry of calculatorRegistry) {
      expect(markdown).toContain(`[${entry.displayName}]`);
    }
  });

  it("renders every calculator route and its methodology page", async () => {
    for (const entry of calculatorRegistry) {
      const calculator = await renderMarkdownForPath(routePath(entry));
      expect(calculator, routePath(entry)).not.toBeNull();
      expect(calculator).toContain(entry.displayName);
      // Every calculator's FAQ copy reaches the markdown twin, with no
      // site-relative links left behind (agents read these out of context).
      expect(calculator, routePath(entry)).toContain("## Common questions");
      expect(calculator).not.toMatch(/\]\(\//);
      expect(calculator, routePath(entry)).toContain("## Related calculators");
      // Worked figures reach agents as a real markdown table.
      if (WORKED_FIGURE_IDS.includes(entry.id)) expect(calculator, routePath(entry)).toMatch(/^\| --- \|/m);

      const methodology = await renderMarkdownForPath(`/methodology/${entry.slug}`);
      expect(methodology, entry.slug).not.toBeNull();
      expect(methodology).toContain("## Engines and formulas");
      expect(methodology).toContain(`# How the ${entry.displayName} works`);
      if (entry.rulePackDependencies.length > 0) {
        // Pack sources render inline: authority, linked title, retrieval date.
        expect(methodology, entry.slug).toMatch(/\(retrieved \d{4}-\d{2}-\d{2}\)/);
      }
    }
  });

  it("renders the trust and developer pages with substantial content", async () => {
    for (const page of CONTENT_PAGES) {
      const markdown = await renderMarkdownForPath(page.path);
      expect(markdown, page.path).not.toBeNull();
      // Agent-legitimacy checks look for 500+ characters of real content.
      expect((markdown as string).length, page.path).toBeGreaterThan(500);
      expect(markdown).toContain(`# ${page.title}`);
    }
  });

  it("renders sources and changelog", async () => {
    expect(await renderMarkdownForPath("/sources")).toContain("rule pack");
    expect(await renderMarkdownForPath("/changelog")).toContain("Changelog");
  });

  it("normalises trailing slashes", async () => {
    expect(await renderMarkdownForPath("/calculators/")).toEqual(await renderMarkdownForPath("/calculators"));
  });

  it("returns null for unknown paths", async () => {
    expect(await renderMarkdownForPath("/no-such-page")).toBeNull();
    expect(await renderMarkdownForPath("/methodology/no-such-slug")).toBeNull();
  });
});

describe("notFoundMarkdown", () => {
  it("points agents at the sitemap and llms.txt", async () => {
    const markdown = notFoundMarkdown("/missing");
    expect(markdown).toMatch(/^# 404/);
    expect(markdown).toContain("sitemap.xml");
    expect(markdown).toContain("llms.txt");
    expect(markdown).toContain("`/missing`");
  });
});
