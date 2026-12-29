import { expect, test, type Page } from "@playwright/test";
import { loadPhrases } from "@/server/language/load-phrases";
import { languageDetails } from "@/shared/languages";
import { phrases } from "@/shared/phrases/en";
import { fill } from "@/shared/phrases/fill";
import { openInEnglish } from "@/tests/pages/open-in-language";
import { listPeople } from "@/tests/pages/list-people";
import { makeInvite } from "@/tests/pages/make-invite";
import { signInAsPriya } from "@/tests/pages/sign-in-as-priya";
import { addByTyping, fillPerson, startFamily } from "@/tests/pages/start-family";

const { family, home, join, relations, settings, setup, voice } = phrases;

/** Chrome's pretend microphone plays beeps, and the fake Sarvam "hears" the same words each time. */
async function talk(page: Page) {
  await page.getByRole("button", { name: voice.start }).click();
  await page.getByRole("button", { name: voice.stop }).click();
}

test("talking makes a list to check, and nothing is saved before that", async ({ page }) => {
  await startFamily(page);
  await talk(page);

  await expect(page.getByRole("heading", { name: setup.reviewTitle })).toBeVisible();
  const names = page.getByLabel(setup.personName);
  await expect(names).toHaveCount(3);
  await expect(names.nth(0)).toHaveValue("Appa");
  await expect(names.nth(1)).toHaveValue("Paati");
  // "My brother" had no name, so it is left for her to fill in.
  await expect(names.nth(2)).toHaveValue("");
  await expect(page.getByLabel(setup.relation).nth(1)).toHaveValue("grandmother");

  // Leaving now must save nobody.
  const secondPage = await page.context().newPage();
  await secondPage.goto("/home");
  await expect(listPeople(secondPage)).toHaveCount(1);
  await secondPage.close();

  await names.nth(2).fill("Arjun");
  await page.getByLabel(setup.agree).check();
  await page.getByRole("button", { name: fill(setup.save, { count: 3 }) }).click();

  await expect(page).toHaveURL("/home");
  await page.goto("/home");
  for (const name of ["Priya", "Appa", "Paati", "Arjun"]) {
    await expect(listPeople(page).filter({ hasText: name })).toBeVisible();
  }
});

test("saying more adds to the list, and keeps corrections", async ({ page }) => {
  await startFamily(page);
  await talk(page);
  await page.getByLabel(setup.personName).nth(2).fill("Arjun");
  await page.getByRole("button", { name: fill(setup.removePerson, { name: "Appa" }) }).click();
  await page.getByRole("button", { name: setup.sayMore }).click();
  await talk(page);

  const names = page.getByLabel(setup.personName);
  await expect(names).toHaveCount(4);
  await expect(names.nth(0)).toHaveValue("Paati");
  await expect(names.nth(1)).toHaveValue("Arjun");
  await expect(names.nth(2)).toHaveValue("Appa");
});

test("cancelling a recording sends nothing", async ({ page }) => {
  const sent: string[] = [];
  page.on("request", (request) => sent.push(new URL(request.url()).pathname));
  await startFamily(page);
  await page.getByRole("button", { name: voice.start }).click();
  await page.getByRole("button", { name: voice.cancel }).click();

  await expect(page.getByRole("button", { name: voice.start })).toBeVisible();
  expect(sent).not.toContain("/api/voice");
});

for (const code of ["nothing_heard", "limit_reached", "ai_unavailable"] as const) {
  test(`trouble hearing says so, and typing still works: ${code}`, async ({ page }) => {
    await page.route("/api/voice", (route) =>
      route.fulfill({ status: 503, json: { error: { code, requestId: "test" } } }),
    );
    await startFamily(page);
    await talk(page);

    const text = code === "ai_unavailable" ? voice.problems.failed : voice.problems[code];
    await expect(page.getByText(text)).toBeVisible();
    await addByTyping(page, "Appa", "father");
  });
}

test("what was said stays on screen when no list can be made", async ({ page }) => {
  await page.route("/api/family/draft", (route) => route.abort());
  await startFamily(page);
  await talk(page);

  await expect(page.getByText(setup.notRead)).toBeVisible();
  await expect(page.getByText(/My father, we call him Appa/)).toBeVisible();
  await expect(page.getByLabel(setup.personName)).toHaveCount(1);
});

test("a refused microphone says so and offers typing", async ({ page }) => {
  await page.addInitScript(() => {
    navigator.mediaDevices.getUserMedia = () =>
      Promise.reject(new DOMException("no", "NotAllowedError"));
  });
  await startFamily(page);
  await page.getByRole("button", { name: voice.start }).click();
  await expect(page.getByText(voice.problems.refused)).toBeVisible();
  await expect(page.getByRole("button", { name: voice.typeInstead })).toBeVisible();
});

test("nobody is added without their agreement, or with a wrong phone number", async ({ page }) => {
  await startFamily(page);
  await page.getByRole("button", { name: voice.typeInstead }).click();
  await page.getByLabel(setup.personName).fill("Appa");
  await page.getByLabel(setup.relation).selectOption(relations.father);
  const saveButton = page.getByRole("button", { name: setup.saveOne });
  await expect(saveButton).toBeDisabled();

  await page.getByLabel(setup.agree).check();
  await expect(saveButton).toBeEnabled();
  await page.getByText(setup.moreDetails).click();
  await page.getByLabel(setup.phone).fill("12345");
  await page.getByRole("button", { name: setup.saveOne }).click();
  await expect(page.getByText(setup.phoneProblem)).toBeVisible();
  await expect(page.getByLabel(setup.personName)).toHaveValue("Appa");
});

test("an invite works once, on another phone, without an account", async ({ page, browser }) => {
  await startFamily(page);
  await addByTyping(page, "Appa", "father");
  const link = await makeInvite(page, "Appa");

  const phone = await openInEnglish(browser);
  const appaPage = await phone.newPage();
  const response = await appaPage.goto(link);
  expect(response?.headers()["cache-control"]).toContain("no-store");
  expect(response?.headers()["referrer-policy"]).toBe("strict-origin");
  // Opening it again changes nothing.
  await appaPage.reload();
  await expect(
    appaPage.getByRole("heading", { name: fill(join.title, { inviter: "Priya" }) }),
  ).toBeVisible();

  await appaPage.getByRole("button", { name: join.withoutAccount }).click();
  await expect(appaPage).toHaveURL("/home");
  await appaPage.goto("/home");
  await expect(listPeople(appaPage).filter({ hasText: "Priya" })).toBeVisible();
  await expect(listPeople(appaPage).filter({ hasText: "Appa" })).toContainText(family.you);
  // Only the admin can invite or add people.
  await expect(appaPage.getByRole("button", { name: family.invite })).toHaveCount(0);
  await expect(appaPage.getByRole("link", { name: family.addMember })).toHaveCount(0);
  await appaPage.goto("/setup?add=yes");
  await expect(appaPage).toHaveURL("/home");

  await appaPage.goto("/settings");
  await appaPage.getByRole("button", { name: settings.signOut }).click();
  await expect(appaPage.getByText(settings.signOutWarning).filter({ visible: true })).toBeVisible();
  await phone.close();

  await page.reload();
  await expect(page.getByRole("heading", { name: family.notHere })).toHaveCount(0);

  const stranger = await browser.newContext();
  const strangerPage = await stranger.newPage();
  await strangerPage.goto(link);
  await expect(strangerPage.getByRole("heading", { name: join.invalidTitle })).toBeVisible();
  await stranger.close();
});

test("someone who lost their sign-in comes back with a new link", async ({ page, browser }) => {
  await startFamily(page);
  await addByTyping(page, "Appa", "father");
  const firstLink = await makeInvite(page, "Appa");
  const oldPhone = await openInEnglish(browser);
  const oldPage = await oldPhone.newPage();
  await oldPage.goto(firstLink);
  await oldPage.getByRole("button", { name: join.withoutAccount }).click();
  await expect(oldPage).toHaveURL("/home");

  await page.goto("/home");
  const appa = listPeople(page).filter({ hasText: "Appa" });
  const medicinesPath = await appa.locator('a[href$="/medicines"]').first().getAttribute("href");
  await page.goto(medicinesPath?.replace("/medicines", "/details") ?? "");
  await expect(page.getByRole("heading", { name: family.lostSignIn })).toBeVisible();
  await page.getByRole("button", { name: `${family.newLink}, Appa` }).click();
  await page.getByRole("button", { name: family.copied }).waitFor();
  const newLink = await page.evaluate(() => navigator.clipboard.readText());

  const newPhone = await openInEnglish(browser);
  const newPage = await newPhone.newPage();
  await newPage.goto(newLink);
  await newPage.getByRole("button", { name: join.withoutAccount }).click();
  await expect(newPage).toHaveURL("/home");
  await expect(listPeople(newPage).filter({ hasText: "Appa" })).toContainText(family.you);
  await oldPhone.close();
  await newPhone.close();
});

test("an invite can be joined with Google", async ({ page, browser }) => {
  await startFamily(page);
  await addByTyping(page, "Appa", "father");
  const link = await makeInvite(page, "Appa");

  const laptop = await openInEnglish(browser);
  const appaPage = await laptop.newPage();
  await appaPage.goto(link);
  await appaPage.getByRole("button", { name: join.withGoogle }).click();
  await expect(appaPage).toHaveURL("/home");
  await appaPage.goto("/home");
  await expect(listPeople(appaPage).filter({ hasText: "Appa" })).toContainText(family.you);
  await laptop.close();
});

test("someone invited chooses a language first", async ({ page, browser }) => {
  const inTamil = loadPhrases("ta");
  await startFamily(page);
  await addByTyping(page, "Appa", "father");
  const link = await makeInvite(page, "Appa");

  const phone = await browser.newContext();
  const appaPage = await phone.newPage();
  await appaPage.goto(link);
  await appaPage.getByRole("radio", { name: languageDetails.ta.name }).check();
  await appaPage.getByRole("button", { name: inTamil.welcome.continue }).click();
  await appaPage.getByRole("button", { name: inTamil.join.withoutAccount }).click();
  await expect(appaPage).toHaveURL("/home");
  await appaPage.goto("/home");
  await expect(appaPage.getByRole("heading", { name: inTamil.home.title })).toBeVisible();
  await phone.close();
});

test("someone signed in without a family can join, and someone in one is told", async ({
  page,
  browser,
}) => {
  await startFamily(page);
  await addByTyping(page, "Appa", "father");
  const link = await makeInvite(page, "Appa");
  await page.goto(link);
  await expect(page.getByRole("heading", { name: join.alreadyTitle })).toBeVisible();

  const laptop = await browser.newContext();
  const appaPage = await laptop.newPage();
  await signInAsPriya(appaPage);
  await appaPage.goto(link);
  await appaPage.getByRole("button", { name: fill(join.joinNow, { name: "Appa" }) }).click();
  await expect(appaPage).toHaveURL("/home");
  await appaPage.goto("/home");
  await laptop.close();
});

test("the family page sends someone without a family to start one", async ({ page }) => {
  await signInAsPriya(page, "/home");
  await expect(page).toHaveURL("/setup");
  await expect(page.getByLabel(setup.nameLabel)).toHaveValue("Priya");
});

test("a new family member can be added later", async ({ page }) => {
  await startFamily(page);
  await addByTyping(page, "Appa", "father");
  await page.getByRole("link", { name: family.addMember }).click();
  await fillPerson(page, "Paati", "grandmother");
  await expect(page.getByRole("heading", { name: home.title })).toBeVisible();
  await expect(listPeople(page)).toHaveCount(3);

  // The page starts fresh each time, without the person added before.
  await page.getByRole("link", { name: family.addMember }).click();
  await fillPerson(page, "Arjun", "brother");
  await expect(listPeople(page)).toHaveCount(4);
});
