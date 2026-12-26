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

test("the tab and home screen icons open without signing in", async ({ page, request }) => {
  await page.goto("/");

  for (const icon of ["icon", "apple-touch-icon"]) {
    const address = await page.locator(`link[rel="${icon}"]`).getAttribute("href");
    const response = await request.get(address ?? "");

    expect(response.headers()["content-type"]).toMatch(/^image\//);
  }
});

test("search engines and shared links get only what is public", async ({ page, request }) => {
  const sitemap = await (await request.get("/sitemap.xml")).text();
  expect(sitemap.match(/<loc>[^<]+/g)).toHaveLength(2);
  expect(await (await request.get("/robots.txt")).text()).toContain("/sitemap.xml");

  await page.goto("/emergency");
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", /\/emergency$/);
  await expect(page.locator('meta[property="og:title"]')).toHaveAttribute(
    "content",
    new RegExp(phrases.search.emergencyTitle),
  );
  const pictureAddress = await page.locator('meta[property="og:image"]').getAttribute("content");
  const picture = await request.get(new URL(pictureAddress ?? "").pathname);
  expect(picture.headers()["content-type"]).toBe("image/png");

  await page.goto("/welcome");
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
});
