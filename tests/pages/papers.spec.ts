import { expect, test, type Page } from "@playwright/test";
import { phrases } from "@/shared/phrases/en";
import { fill } from "@/shared/phrases/fill";
import { makeInvite } from "@/tests/pages/make-invite";
import { openInEnglish } from "@/tests/pages/open-in-language";
import { signInAsPriya } from "@/tests/pages/sign-in-as-priya";
import { addByTyping, startFamily } from "@/tests/pages/start-family";

const { answers, check, health, join, medicines, papers, start, titles } = phrases;

function daysAgo(days: number) {
  return new Date(Date.now() - days * 86_400_000).toISOString().slice(0, 10);
}

/** Next.js keeps the page someone just left, but hidden. So this looks only at the open one. */
const fileInput = (page: Page) => {
  // Where papers are already saved, a laptop shows only a plus sign, with another name.
  const button = page
    .getByRole("button", { name: papers.chooseFile })
    .or(page.getByRole("button", { name: papers.addTitle }));

  return page
    .locator("div:visible")
    .filter({ has: button })
    .locator(`input[aria-label="${papers.chooseFile}"]`)
    .first();
};

/** The fake Sarvam finds the paper's name inside the PDF. See tests/fakes/fake-papers.mjs. */
async function addPaper(page: Page, id: string, date = daysAgo(10)) {
  await fileInput(page).setInputFiles({
    name: "paper.pdf",
    mimeType: "application/pdf",
    buffer: Buffer.from(`%PDF-1.4 fake-paper: ${id} ${date}`),
  });
  await expect(page).toHaveURL(/\/records\/.+\/check/);
}

async function openPapersOfPaati(page: Page) {
  await startFamily(page);
  await addByTyping(page, "Paati", "grandmother");
  await page.goto("/home");
  await expect(page.getByRole("heading", { name: start.title })).toBeVisible();
}

const chooseWhose = (page: Page, name = "Paati") =>
  page.getByLabel(check.whose).selectOption({ label: name });
const save = (page: Page) =>
  page.getByRole("button", { name: fill(check.save, { name: "Paati" }) }).click();
const openTab = (page: Page, tab: string) =>
  page.getByRole("navigation", { name: "Paati" }).getByRole("link", { name: tab }).click();

async function addAnother(page: Page, id: string, date?: string) {
  await page.getByRole("link", { name: titles.papers }).click();
  await expect(page.getByRole("heading", { name: titles.papers })).toBeVisible();
  await addPaper(page, id, date);
}

test("two prescriptions become a medicine list, with the old dose replaced", async ({ page }) => {
  await openPapersOfPaati(page);
  await addPaper(page, "printed-1-paati-october", daysAgo(40));

  // Nobody has a full name yet, so nobody is chosen for her.
  await expect(page.getByRole("button", { name: check.first.person })).toBeDisabled();
  await chooseWhose(page);
  await expect(
    page.getByText(fill(check.rememberName, { person: "Paati", name: "Akhila R" })),
  ).toBeVisible();
  await save(page);
  await expect(page).toHaveURL(/\/medicines\?saved=yes$/);
  await expect(page.getByRole("listitem").filter({ hasText: "Amlodipine 2.5 mg" })).toBeVisible();

  await addAnother(page, "printed-2-paati-december");
  // Her full name is known now, and so is the doctor.
  await expect(
    page.getByRole("button", { name: fill(check.save, { name: "Paati" }) }),
  ).toBeEnabled();
  await save(page);

  await expect(page.getByRole("listitem").filter({ hasText: "Amlodipine 5 mg" })).toBeVisible();
  await expect(page.getByRole("listitem").filter({ hasText: "Amlodipine 2.5 mg" })).toHaveCount(0);
  await expect(page.getByRole("region").filter({ hasText: "Atorvastatin" })).toContainText(
    fill(answers.notOnLatest, { doctor: "Dr. Kumar" }),
  );
  // Once under morning, and once under night.
  await expect(page.getByRole("listitem").filter({ hasText: "Paracetamol" })).toHaveCount(2);

  // The same paper again asks first.
  await addAnother(page, "printed-2-paati-december");
  await save(page);
  await expect(page.getByText(check.problems.already_saved)).toBeVisible();
  await expect(page.getByRole("button", { name: check.saveAgain })).toBeEnabled();
});

test("a medicine that was hard to read must be checked, and can be corrected", async ({ page }) => {
  await openPapersOfPaati(page);
  await addPaper(page, "printed-4-paati-eye-doctor");
  await chooseWhose(page);

  const name = "Carboxymethylcellulose 0.5%";
  await expect(
    page.getByRole("button", { name: fill(check.first.item, { name: "Carboxymethylcellulose" }) }),
  ).toBeDisabled();
  await page.getByRole("button", { name: fill(check.editItem, { name }) }).click();
  await expect(
    page.getByText(fill(check.paperTimes, { times: "4 times a day, both eyes" })),
  ).toBeVisible();
  await page.getByLabel(check.strength).fill("1%");
  await page.getByLabel(answers.times.as_needed).check();
  await page.getByRole("button", { name: check.done, exact: true }).click();
  await page
    .getByRole("button", { name: fill(check.removeItem, { name: "Omega-3 500 mg" }) })
    .waitFor({
      state: "detached",
    });
  await page
    .getByRole("button", { name: fill(check.editItem, { name: "Omega-3 500 mg" }) })
    .click();
  await page
    .getByRole("button", { name: fill(check.removeItem, { name: "Omega-3 500 mg" }) })
    .click();
  await save(page);

  await expect(
    page.getByRole("listitem").filter({ hasText: "Carboxymethylcellulose 1%" }),
  ).toBeVisible();
  await expect(page.getByRole("listitem").filter({ hasText: "Omega-3" })).toHaveCount(0);
});

test("a lab report fills Health, with the value before it", async ({ page }) => {
  await openPapersOfPaati(page);
  await addPaper(page, "report-1-paati-december-14", daysAgo(20));
  await chooseWhose(page);
  await save(page);
  await expect(page).toHaveURL(/\/health\?saved=yes$/);
  // The report, with its four results inside.
  await expect(page.getByRole("listitem")).toHaveCount(5);

  await page.getByRole("link", { name: papers.addTitle }).click();
  await addPaper(page, "report-2-paati-december-28", daysAgo(5));
  await save(page);

  // The newest report comes first.
  const sugar = page.getByRole("listitem").filter({ hasText: health.kinds.sugar_fasting }).first();
  await expect(sugar).toContainText("128 mg/dL");
  await expect(sugar).toContainText("City Lab");
  await expect(sugar).toContainText("Before that, 132 mg/dL");
  await openTab(page, titles.medicines);
  await expect(page.getByText(medicines.emptyTitle)).toBeVisible();
});

test("a paper that can't be read can be typed in", async ({ page }) => {
  await openPapersOfPaati(page);
  await addPaper(page, "unreadable");
  await expect(page.getByText(check.unreadable)).toBeVisible();
  await page.getByLabel(check.whatIsIt).selectOption({ label: papers.types.prescription });
  await chooseWhose(page);
  await page
    .getByRole("button", { name: new RegExp(`^${fill(check.editItem, { name: check.noDoctor })}`) })
    .click();
  await page.getByLabel(check.date, { exact: true }).fill(daysAgo(3));
  await page.getByLabel(check.doctorName, { exact: true }).fill("Dr. Meena");
  await page.getByRole("button", { name: check.done, exact: true }).click();
  await page.getByRole("button", { name: check.addMedicine, exact: true }).click();
  // An empty one can't be left in the list, by either button.
  await page.getByRole("button", { name: check.done, exact: true }).click();
  await expect(page.getByLabel(check.medicineName)).toBeFocused();
  await page.getByRole("button", { name: check.addMedicine, exact: true }).click();
  await expect(page.getByLabel(check.medicineName)).toHaveCount(1);
  await expect(page.getByText(check.missing.medicineName)).toBeVisible();
  await page.getByLabel(check.medicineName).fill("Calcium");
  await expect(page.getByText(check.missing.medicineName)).toBeHidden();
  await page.getByRole("button", { name: check.done, exact: true }).click();
  await save(page);

  await expect(page.getByRole("listitem").filter({ hasText: "Calcium" })).toContainText(
    "Dr. Meena",
  );
});

test("a bill is not saved as a prescription", async ({ page }) => {
  await openPapersOfPaati(page);
  await addPaper(page, "other-1-pharmacy-bill");
  await expect(page.getByText(check.notAPaper)).toBeVisible();
  await expect(page.getByRole("button", { name: check.first.type })).toBeDisabled();

  await page
    .getByRole("button", { name: fill(papers.removePaper, { paper: papers.names.unknown }) })
    .click();
  await page.getByRole("button", { name: papers.removeYes }).click();
  await expect(page).toHaveURL(/\/records$/);
  await expect(page.getByText(papers.toCheckTitle)).toHaveCount(0);
});

test("a photo is sent as a smaller JPEG", async ({ page }) => {
  await openPapersOfPaati(page);
  await fileInput(page).setInputFiles("tests/data/papers/handwritten-5-paati-bad-photo.jpg");
  await expect(page).toHaveURL(/\/records\/.+\/check/);
  await expect(page.getByRole("heading", { name: check.title })).toBeVisible();

  const photo = page.getByAltText(papers.photo);
  await expect
    .poll(() => photo.evaluate((image: HTMLImageElement) => image.naturalWidth))
    .toBeGreaterThan(500);
  const file = await page.request.get((await photo.getAttribute("src")) ?? "");
  expect(file.headers()).toMatchObject({
    "content-type": "image/jpeg",
    "cache-control": "private, no-store",
    "x-content-type-options": "nosniff",
  });
});

test("a file that isn't a photo says so", async ({ page }) => {
  await openPapersOfPaati(page);
  await fileInput(page).setInputFiles({
    name: "photo.jpg",
    mimeType: "image/jpeg",
    buffer: Buffer.from("no"),
  });
  await expect(page.getByText(papers.problems.unreadable_file)).toBeVisible();
});

test("trouble reading keeps the photo, and it can be read later", async ({ page }) => {
  await openPapersOfPaati(page);
  await page.route("**/status", (route) => route.abort());
  await addPaper(page, "printed-2-paati-december");
  await expect(page.getByText(papers.readingStopped)).toBeVisible();

  await page.goto("/home");
  await page.unroute("**/status");
  // The first steps offer the only paper that waits.
  await page.getByRole("link", { name: start.checkNow }).click();
  await expect(page.getByRole("heading", { name: check.title })).toBeVisible();

  // Without the first steps, it is named on Home by what the paper says.
  await page.goto("/home");
  await page.getByRole("button", { name: start.close }).click();
  const name = fill(papers.from, { type: papers.types.prescription, writer: "Dr. Kumar" });
  await expect(page.getByRole("link", { name })).toBeVisible();
  await page.screenshot({ path: test.info().outputPath("to-check.png") });
});

test("the family sees a saved paper, a stranger never does, and only the admin removes it", async ({
  page,
  browser,
}) => {
  await openPapersOfPaati(page);
  await addPaper(page, "printed-2-paati-december");
  await expect(page.getByRole("heading", { name: check.title })).toBeVisible();
  const recordId = /records\/(.+)\/check/.exec(page.url())?.[1];
  const fileAddress = `/api/records/${recordId}/file`;

  const link = await makeInvite(page, "Paati");
  const paatiPage = await (await openInEnglish(browser)).newPage();
  await paatiPage.goto(link);
  await paatiPage.getByRole("button", { name: join.withoutAccount }).click();
  await expect(paatiPage).toHaveURL("/home");
  await paatiPage.goto("/home");
  const strangerPage = await (await browser.newContext()).newPage();
  await signInAsPriya(strangerPage);

  // Not saved yet, so it is private to Priya.
  expect((await page.request.get(fileAddress)).status()).toBe(200);
  expect((await paatiPage.request.get(fileAddress)).status()).toBe(404);

  await page.goto(`/records/${recordId}/check`);
  await chooseWhose(page);
  await save(page);
  await expect(page).toHaveURL(/\/medicines\?saved=yes$/);
  const personAddress = page.url().split("?")[0];

  await paatiPage.goto(`/records/${recordId}`);
  await expect(paatiPage.getByRole("heading", { name: papers.types.prescription })).toBeVisible();
  await expect(
    paatiPage.getByRole("button", {
      name: fill(papers.removePaper, { paper: papers.names.prescription }),
    }),
  ).toHaveCount(0);
  expect((await paatiPage.request.get(fileAddress)).status()).toBe(200);
  expect((await strangerPage.request.get(fileAddress)).status()).toBe(404);
  await strangerPage.goto(personAddress);
  await expect(strangerPage.getByRole("listitem").filter({ hasText: "Amlodipine" })).toHaveCount(0);

  await page.goto(`/records/${recordId}`);
  const remove = page.getByRole("button", {
    name: fill(papers.removePaper, { paper: papers.names.prescription }),
  });
  await remove.click();
  await expect(page.getByRole("dialog")).toBeVisible();
  // The safe answer has the focus, and Escape leaves everything as it was.
  await expect(page.getByRole("button", { name: papers.keep })).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toBeHidden();
  await remove.click();
  await page.getByRole("button", { name: papers.removeYes }).click();
  await expect(page).toHaveURL(/\/records$/);
  await page.goto(personAddress);
  await expect(page.getByText(medicines.emptyTitle)).toBeVisible();
  expect((await page.request.get(fileAddress)).status()).toBe(404);
});

test("a PDF shows beside the form on a laptop, and a phone never loads it", async ({ page }, {
  project,
}) => {
  const loadedFiles: string[] = [];
  page.on("request", (request) => {
    if (request.url().endsWith("/file")) {
      loadedFiles.push(request.url());
    }
  });
  await openPapersOfPaati(page);
  await addPaper(page, "printed-1-paati-october");
  await expect(page.getByRole("heading", { name: check.title })).toBeVisible();
  await expect(page.getByRole("link", { name: papers.openPdf })).toBeVisible();

  if (project.name === "laptop") {
    await expect(page.getByTitle(papers.photo)).toBeVisible();
    await expect.poll(() => loadedFiles.length).toBeGreaterThan(0);
  } else {
    await expect(page.getByTitle(papers.photo)).toHaveCount(0);
    expect(loadedFiles).toEqual([]);
  }
});
