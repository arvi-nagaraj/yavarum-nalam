import { expect, test } from "@playwright/test";
import { phrases } from "@/shared/phrases/en";
import { signInAsPriya } from "@/tests/pages/sign-in-as-priya";

const { titles } = phrases;

const comingSoonPages = {
  "/calls/new": titles.afterCall,
};

for (const [address, title] of Object.entries(comingSoonPages)) {
  test(`${address} opens`, async ({ page }) => {
    await signInAsPriya(page);
    await page.goto(address);
    await expect(page.getByRole("heading", { level: 1, name: title })).toBeVisible();
    await expect(page.getByText(phrases.states.comingSoonTitle)).toBeVisible();
  });
}

test("the landing page opens", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(phrases.landing.title);
});

test("a wrong address says so", async ({ page }) => {
  const response = await page.goto("/nowhere");
  expect(response?.status()).toBe(404);
  await expect(page.getByText(phrases.states.notFoundTitle)).toBeVisible();
});

for (const address of ["/", "/welcome", "/nowhere"]) {
  test(`${address} opens in the dark theme without a script warning`, async ({ page }) => {
    const warnings: string[] = [];
    page.on("console", (message) => {
      if (message.text().includes("script tag")) {
        warnings.push(message.text());
      }
    });
    await page.emulateMedia({ colorScheme: "dark" });
    await page.goto(address);
    await page.waitForLoadState("networkidle");

    expect(warnings).toEqual([]);
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
    await page.emulateMedia({ colorScheme: "light" });
    await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
  });
}

test("the health check replies", async ({ request }) => {
  expect(await (await request.get("/api/health")).json()).toEqual({ data: { status: "ok" } });
});
