import { expect, test } from "@playwright/test";
import { phrases } from "@/shared/phrases/en";
import { addByTyping, startFamily } from "@/tests/pages/start-family";

test("112 shows while waiting, and stays above the answer", async ({ page }) => {
  await startFamily(page);
  let sendAnswer = () => {};
  const isReleased = new Promise<void>((resolve) => (sendAnswer = resolve));

  await page.route("**/api/ask", async (route) => {
    await isReleased;
    const answer = {
      kind: "medicines",
      title: "Paati takes",
      personId: "paati",
      medicines: [],
      sources: [],
    };
    await route.fulfill({ json: { data: answer } });
  });

  await page.goto("/ask");
  await page.getByRole("button", { name: phrases.voice.typeInstead }).click();
  await page.getByLabel(phrases.ask.fieldLabel).fill("Paati fell last month. Which tablets?");
  await page.getByRole("button", { name: phrases.ask.send, exact: true }).click();
  await expect(page.getByRole("link", { name: /112/ })).toBeVisible();

  sendAnswer();
  await expect(page.getByText("Paati takes")).toBeVisible();
  await expect(page.getByRole("link", { name: /112/ })).toBeVisible();
});

test("a spoken question is answered, and misheard words can be changed", async ({ page }) => {
  const { answers, ask, voice } = phrases;
  let heardText = "What does Party take?";
  await page.route("**/api/voice", (route) =>
    route.fulfill({ json: { data: { text: heardText } } }),
  );
  await startFamily(page);
  await addByTyping(page, "Paati", "grandmother");

  async function speak() {
    await page.getByRole("button", { name: voice.start }).click();
    await page.getByRole("button", { name: voice.stop }).click();
  }

  await page.goto("/ask");
  await expect(page.getByText(ask.example("Paati"))).toBeVisible();
  await speak();
  await expect(page.getByRole("heading", { name: ask.quote(heardText) })).toBeVisible();

  await page.getByRole("button", { name: ask.changeWords }).click();
  await expect(page.getByRole("textbox")).toBeFocused();
  await expect(page.getByRole("textbox")).toHaveValue(heardText);
  await page.getByRole("textbox").fill("What does Paati take?");
  await page.getByRole("button", { name: ask.send, exact: true }).click();
  await expect(page.getByText(answers.nothingText("Paati"))).toBeVisible();

  heardText = "பாட்டி கீழே விழுந்துட்டாங்க";
  await page.getByRole("button", { name: ask.talkInstead }).click();
  await speak();
  await expect(page.getByRole("link", { name: /112/ })).toBeVisible();
});
