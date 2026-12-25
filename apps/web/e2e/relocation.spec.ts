import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

const PATH = "/au/pay-tax/leaving-australia-calculator";
const results = (page: Page) => page.getByRole("region", { name: "Results" });

async function ready(page: Page): Promise<void> {
  await expect(page.locator("[data-money]").first()).toHaveText(/\$[\d,]+/, { timeout: 20_000 });
}

const overflow = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);

test("answers for the default household, behind the draft rules banner", async ({ page }) => {
  await page.goto(PATH);
  await ready(page);
  await expect(page.getByText(/Draft rules/).first()).toBeVisible();
  await expect(page.getByText("More net wealth at the end in Singapore than in Sydney", { exact: false })).toBeVisible();
});

test("the destination and the leaving plan both change the answer", async ({ page }) => {
  await page.goto(PATH);
  await ready(page);
  const headline = page.locator("[data-money]").first();
  const singapore = await headline.innerText();
  await page.locator("#la-destination").selectOption("gb");
  await expect(headline).not.toHaveText(singapore);
  const unitedKingdom = await headline.innerText();
  await page.locator("#la-strategy").selectOption("sell-abroad");
  await expect(headline).not.toHaveText(unitedKingdom);
});

test("an unreadable entry is explained instead of calculated", async ({ page }) => {
  await page.goto(PATH);
  await ready(page);
  await page.locator("summary", { hasText: "Australian property" }).click();
  await page.locator("#la-homeValue").fill("abc");
  await expect(results(page).getByText("Some entries need attention", { exact: false })).toBeVisible();
});

test("a shared link restores the scenario", async ({ page }) => {
  await page.goto(PATH);
  await ready(page);
  await page.locator("#la-destination").selectOption("ae");
  await page.getByRole("button", { name: "Share", exact: true }).click();
  await expect(page).toHaveURL(/[?&]s=/);
  await page.reload();
  await expect(page.locator("#la-destination")).toHaveValue("ae");
});

test("every section opens and passes the accessibility checks", async ({ page }) => {
  test.setTimeout(90_000);
  await page.goto(PATH);
  await ready(page);
  await page.getByRole("button", { name: "Open every section" }).click();
  await expect(page.getByText(/^Working out/)).toHaveCount(0, { timeout: 60_000 });
  const report = await new AxeBuilder({ page }).exclude("header nav").withTags(["wcag2a", "wcag2aa"]).analyze();
  expect(report.violations).toEqual([]);
});

test.describe("phone", () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  test("wide tables scroll inside themselves, never the page", async ({ page }) => {
    test.setTimeout(90_000);
    await page.goto(PATH);
    await ready(page);
    expect(await overflow(page)).toBeLessThanOrEqual(0);
    await page.getByRole("button", { name: "Open every section" }).click();
    await expect(page.getByText(/^Working out/)).toHaveCount(0, { timeout: 60_000 });
    expect(await overflow(page)).toBeLessThanOrEqual(0);
  });
});
