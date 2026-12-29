import { expect, test } from "@playwright/test";
import { phrases } from "@/shared/phrases/en";
import { fill } from "@/shared/phrases/fill";
import { addByTyping, startFamily } from "@/tests/pages/start-family";

const { ask, check, home, papers, start, voice } = phrases;

test("the first steps add a paper, and questions can be tapped, typed or spoken", async ({
  page,
}) => {
  await startFamily(page);
  await addByTyping(page, "Paati", "grandmother");
  await page.goto("/home");
  await expect(page.getByRole("button", { name: papers.chooseFile })).toBeEnabled();

  const longAgo = new Date(Date.now() - 80 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
  await page
    .locator("input[type=file]:not([capture])")
    .last()
    .setInputFiles({
      name: "paper.pdf",
      mimeType: "application/pdf",
      buffer: Buffer.from(`%PDF-1.4 fake-paper: printed-1-paati-october ${longAgo}`),
    });
  await page.getByLabel(check.whose).selectOption({ label: "Paati" });
  await page.getByRole("button", { name: fill(check.save, { name: "Paati" }) }).click();
  await expect(page).toHaveURL(/\/medicines\?saved=yes$/);

  await page.goto("/home");
  // Her 60 days are over, so there is something to ask the doctor.
  await expect(page.getByRole("heading", { name: home.todayTitle })).toBeVisible();
  await expect(
    page.getByRole("link", {
      name: fill(home.personMedicine, { person: "Paati", medicine: "Amlodipine" }),
    }),
  ).toBeVisible();
  await page.screenshot({ path: test.info().outputPath("home.png"), fullPage: true });

  // The first steps ask the first question. After that, asking has its own page.
  await page.getByRole("link", { name: fill(start.question, { person: "Paati" }) }).click();
  await expect(page.getByText("Amlodipine 2.5 mg").first()).toBeVisible();

  await page.goto("/ask");
  // Nobody has had them written yet, so this page asks for them.
  await page.getByRole("button", { name: "When does Paati take Amlodipine?" }).click();
  await expect(page.getByText("Amlodipine 2.5 mg").first()).toBeVisible();

  await page
    .getByRole("textbox", { name: ask.fieldLabel })
    .fill("Which tablets does Paati take at night?");
  await page.getByRole("button", { name: ask.send, exact: true }).click();
  await expect(page.getByText("Night, after food").first()).toBeVisible();

  await page.goto("/ask");
  await expect(page.getByRole("heading", { name: ask.orTap })).toBeVisible();
  await page.screenshot({ path: test.info().outputPath("ask.png") });
  await page.getByRole("button", { name: "When does Paati take Amlodipine?" }).click();
  await expect(page.getByText("Amlodipine 2.5 mg").first()).toBeVisible();
  await page.screenshot({ path: test.info().outputPath("answer.png") });

  await page.route("**/api/voice", (route) =>
    route.fulfill({ json: { data: { text: "What does Paati take?" } } }),
  );
  // Home has the same box, and Ask then opens with the answer.
  await page.goto("/home");
  await page.getByRole("button", { name: voice.start }).click();
  await page.getByRole("button", { name: voice.stop }).click();
  await expect(page.getByText(/Paati takes Amlodipine 2.5 mg \(/)).toBeVisible();
  await expect(page.getByRole("button", { name: ask.changeWords })).toBeVisible();
});
