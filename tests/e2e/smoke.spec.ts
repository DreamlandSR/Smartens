import { expect, test } from "@playwright/test";

test("beranda tampil dengan disclaimer", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1, name: "Smartens" })).toBeVisible();
  await expect(page.getByText("tidak berafiliasi dengan BKN")).toBeVisible();
  await expect(page.locator("html")).toHaveAttribute("lang", "id");
});
