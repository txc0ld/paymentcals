import { expect, test } from "@playwright/test";

test("the latest CPI quarter and wages agree with or without an explicit comparison month", async ({ page }) => {
  await page.goto("/au/pay-tax/inflation-calculator");
  await page.getByLabel("Annual salary", { exact: true }).fill("100000");
  await page.getByLabel("Date of last pay rise").fill("2025-09");

  const comparison = page.getByLabel("Comparison date");
  await expect(comparison).toHaveValue("");
  await expect(comparison).toHaveAttribute("max", /^\d{4}-\d{2}$/);
  const latestMonth = (await comparison.getAttribute("max"))!;
  const result = page.getByRole("status").filter({ hasText: "Salary needed:" });
  await expect(result).toBeVisible();
  await expect(page.getByText(new RegExp(`Salary needed on ${latestMonth}-\\d{2} to keep its 2025-09-30 purchasing power`))).toBeVisible();
  const amount = await result.innerText();
  const wages = page.getByRole("region", { name: "Wages comparison" });
  await expect(wages).toBeVisible();
  const wageResult = await wages.innerText();

  await comparison.fill(latestMonth);
  await expect(comparison).toHaveValue(latestMonth);
  await expect(result).toHaveText(amount);
  await expect(wages).toHaveText(wageResult, { useInnerText: true });
});

test("inflation methodology explains the CPI ratio, not salary package decomposition", async ({ page }) => {
  await page.goto("/methodology/inflation-calculator");
  await expect(page.getByText("Inflation and purchasing power", { exact: false })).toBeVisible();
  await expect(page.getByText(/starting salary multiplied by the comparison CPI/)).toBeVisible();
  await expect(page.getByText(/package decomposition/i)).toHaveCount(0);
});
