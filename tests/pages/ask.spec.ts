import { expect, test } from "@playwright/test";
import { phrases } from "@/shared/phrases/en";
import { fill } from "@/shared/phrases/fill";
import { loadPhrases } from "@/server/language/load-phrases";
import { chooseLanguage } from "@/tests/pages/open-in-language";
import { addByTyping, startFamily } from "@/tests/pages/start-family";

test("emergency numbers are one tap away when Ask can't answer", async ({ page }) => {
  await startFamily(page);
  await page.route("**/api/ask", (route) =>
    route.fulfill({ status: 503, json: { error: { code: "ai_unavailable", requestId: "one" } } }),
  );

  await page.goto("/ask");
  await page.getByRole("button", { name: phrases.voice.typeInstead }).click();
  await page.getByLabel(phrases.ask.fieldLabel).fill("Paati fell down");
  await page.getByRole("button", { name: phrases.ask.send, exact: true }).click();
  // A laptop has this link in its side menu too.
  await page.getByRole("article").getByRole("link", { name: phrases.menu.emergency }).click();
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
  // Nothing is saved yet, so there is no question to suggest.
  await expect(page.getByText(ask.orTap)).toBeHidden();
  await speak();
  await expect(page.getByRole("heading", { name: heardText })).toBeVisible();

  await page.getByRole("button", { name: ask.changeWords }).click();
  await expect(page.getByRole("textbox")).toBeFocused();
  await expect(page.getByRole("textbox")).toHaveValue(heardText);
  await page.getByRole("textbox").fill("What does Paati take?");
  await page.getByRole("button", { name: ask.send, exact: true }).click();
  await expect(page.getByText(fill(answers.nothingText, { person: "Paati" }))).toBeVisible();

  heardText = "பாட்டி கீழே விழுந்துட்டாங்க";
  await speak();
  await expect(page.getByRole("link", { name: /112/ })).toBeVisible();
});

test("the answer is shown and spoken in the chosen language, not the one asked in", async ({
  page,
}) => {
  const inTamil = loadPhrases("ta");
  await page.route("**/api/voice", (route) =>
    route.fulfill({ json: { data: { text: "What does Paati take?" } } }),
  );
  await startFamily(page);
  await addByTyping(page, "Paati", "grandmother");
  await chooseLanguage(page.context(), "ta");
  await page.goto("/ask");

  const speech = page.waitForRequest("**/api/speech");
  await page.getByRole("button", { name: inTamil.voice.start }).click();
  await page.getByRole("button", { name: inTamil.voice.stop }).click();
  const sentence = fill(inTamil.answers.nothingText, { person: "Paati" });
  await expect(page.getByText(sentence)).toBeVisible();
  // A spoken question is answered aloud without another tap.
  expect((await speech).postDataJSON().text).toContain(sentence);
});
