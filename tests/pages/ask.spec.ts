import { expect, test } from "@playwright/test";
import { phrases } from "@/shared/phrases/en";
import { signInAsPriya } from "@/tests/pages/sign-in-as-priya";

test("112 shows while waiting, and stays above the answer", async ({ page }) => {
  await signInAsPriya(page);
  let sendAnswer = () => {};
  const isReleased = new Promise<void>((resolve) => (sendAnswer = resolve));

  await page.route("**/api/ask", async (route) => {
    await isReleased;
    const answer = { kind: "medicines", title: "Paati takes", medicines: [], sources: [] };
    await route.fulfill({ json: { data: answer } });
  });

  await page.goto("/ask");
  await page.getByLabel(phrases.ask.fieldLabel).fill("Paati fell last month. Which tablets?");
  await page.getByRole("button", { name: phrases.ask.send }).click();
  await expect(page.getByRole("link", { name: /112/ })).toBeVisible();

  sendAnswer();
  await expect(page.getByText("Paati takes")).toBeVisible();
  await expect(page.getByRole("link", { name: /112/ })).toBeVisible();
});
