import { expect, test } from "@playwright/test";
import { phrases } from "@/shared/phrases/en";
import { signInAsPriya } from "@/tests/pages/sign-in-as-priya";

const { titles } = phrases;

const comingSoonPages = {
  "/join/sample": titles.join,
  "/home": titles.home,
  "/calls/new": titles.afterCall,
  "/family": titles.family,
  "/people/sample/medicines": titles.medicines,
  "/people/sample/health": titles.health,
  "/people/sample/visits": titles.visits,
  "/people/sample/doctors": titles.doctors,
  "/people/sample/papers": titles.papers,
  "/records/sample/check": titles.checkPaper,
  "/emergency": titles.emergency,
  "/settings": titles.settings,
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

test("a typed question gets an answer", async ({ page }) => {
  await signInAsPriya(page);
  await page.goto("/ask");
  await page.getByLabel(phrases.ask.fieldLabel).fill("What does Paati take for her knee?");
  await page.getByRole("button", { name: phrases.ask.send, exact: true }).click();
  await expect(page.getByText("Paracetamol 650 mg")).toBeVisible();
});

test("the health check replies", async ({ request }) => {
  expect(await (await request.get("/api/health")).json()).toEqual({ data: { status: "ok" } });
});
