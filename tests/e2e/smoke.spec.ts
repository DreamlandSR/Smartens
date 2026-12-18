import { expect, test } from "@playwright/test";

test("halaman depan tampil dengan disclaimer", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("pemahaman");
  await expect(page.getByRole("contentinfo")).toContainText("tidak berafiliasi");
  await expect(page.locator("html")).toHaveAttribute("lang", "id");
});
