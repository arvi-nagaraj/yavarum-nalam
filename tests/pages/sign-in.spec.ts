import { expect, test, type BrowserContext } from "@playwright/test";
import { loadPhrases } from "@/server/language/load-phrases";
import { languageDetails } from "@/shared/languages";
import { phrases } from "@/shared/phrases/en";
import { fill } from "@/shared/phrases/fill";
import { signInAsPriya } from "@/tests/pages/sign-in-as-priya";
import { addByTyping, startFamily } from "@/tests/pages/start-family";

const { settings, setup, signIn, welcome } = phrases;
const { en: english, ta: tamil } = languageDetails;
const inTamil = loadPhrases("ta");
const SESSION_COOKIE = /^sb-.*-auth-token$/;

const pagesThatNeedLogin = [
  "/home",
  "/setup",
  "/family",
  "/ask",
  "/settings",
  "/people/sample/medicines",
  "/records/sample/check",
  "/calls/sample-call",
];

for (const address of pagesThatNeedLogin) {
  test(`${address} sends signed-out people to welcome`, async ({ page }) => {
    await page.goto(address);
    await expect(page).toHaveURL(/\/welcome/);
    await expect(page.getByRole("heading", { level: 1, name: welcome.question })).toBeVisible();
  });
}

for (const address of ["/", "/welcome", "/join/sample", "/emergency"]) {
  test(`${address} stays open to everyone`, async ({ page }) => {
    const response = await page.goto(address);
    expect(response?.status()).toBe(200);
    expect(new URL(page.url()).pathname).toBe(address);
  });
}

test("signing in shows the person's name, and signing out ends it", async ({ page }) => {
  await signInAsPriya(page);
  await expect(page).toHaveURL("/setup");
  await page.goto("/settings");
  await expect(page.getByText(fill(settings.signedInAs, { name: "Priya R" }))).toBeVisible();

  await page.getByRole("button", { name: settings.signOut }).click();
  await expect(page).toHaveURL("/");
  await page.goto("/setup");
  await expect(page).toHaveURL(/\/welcome/);
});

for (const way of ["in another tab", "by losing the cookies"]) {
  test(`Back never shows the family after signing out ${way}`, async ({ page, context }) => {
    const paatiOnScreen = page.getByText("Paati").filter({ visible: true });
    await startFamily(page);
    await addByTyping(page, "Paati", "grandmother");
    await page.goto("/family");
    await page.getByRole("link", { name: "Paati" }).click();
    await expect(page).toHaveURL(/\/medicines$/);

    if (way === "in another tab") {
      const otherTab = await context.newPage();
      await otherTab.goto("/settings");
      await otherTab.getByRole("button", { name: settings.signOut }).click();
      await expect(otherTab).toHaveURL("/");
      // The first tab closes the family's page by itself.
      await expect(page).toHaveURL(/\/welcome/);
    } else {
      await context.clearCookies();
    }

    await page.goBack();
    await expect(page).toHaveURL(/\/welcome/);
    await expect(paatiOnScreen).toHaveCount(0);
  });
}

test("signing out leaves nothing about the family in the tab", async ({ page }) => {
  // The landing page has its own "Paati", so this needs another name.
  await startFamily(page);
  await addByTyping(page, "Meenakshi", "grandmother");
  await page.goto("/family");
  await page.locator('a[href="/settings"]:visible').first().click();
  await page.getByRole("button", { name: settings.signOut }).click();
  await expect(page).toHaveURL("/");

  await expect.poll(() => page.content()).not.toContain("Meenakshi");
});

test("signing in returns to the page they wanted", async ({ page }) => {
  await signInAsPriya(page, "/settings");
  await expect(page).toHaveURL("/settings");
});

for (const next of ["https://example.com", "//example.com/home", "/\\example.com/home"]) {
  test(`an outside next address is refused: ${next}`, async ({ page }) => {
    await signInAsPriya(page, `/welcome?next=${encodeURIComponent(next)}`);
    await expect(page).toHaveURL("/setup");
  });
}

for (const [name, query] of Object.entries({
  cancelled: "error=access_denied",
  "a wrong code": "code=wrong",
  "no code": "",
})) {
  test(`a failed callback shows the message: ${name}`, async ({ page }) => {
    await page.goto(`/auth/callback?next=/settings&${query}`);
    await expect(page.getByText(signIn.failed)).toBeVisible();

    // They can try again from the same screen, and still reach the page they wanted.
    await page.getByRole("button", { name: signIn.continueWithGoogle }).click();
    await expect(page).toHaveURL("/settings");
  });
}

test("the chosen language is used on every page, and remembered", async ({ page }) => {
  await page.goto("/welcome");
  await expect(page.getByRole("radio", { name: english.name })).toBeChecked();
  await page.getByRole("radio", { name: tamil.name }).check();
  // The button changes at once, before anything is saved.
  await page.getByRole("button", { name: inTamil.signIn.continueWithGoogle }).click();
  await expect(page).toHaveURL("/setup");
  await expect(page.getByRole("heading", { name: inTamil.setup.start })).toBeVisible();
  await expect(page.locator("html")).toHaveAttribute("lang", "ta");

  await page.goto("/settings");
  await page.getByLabel(inTamil.settings.language).selectOption("hi");
  await expect(page.locator("html")).toHaveAttribute("lang", "hi");
  await page.goto("/");
  await expect(page.locator("html")).toHaveAttribute("lang", "hi");
});

test.describe("with a browser in Tamil", () => {
  test.use({ locale: "ta-IN" });

  test("the first page is in Tamil", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(inTamil.landing.title);
  });
});

test("page scripts can't read the session, and pages are never kept", async ({ page }) => {
  await signInAsPriya(page);
  expect((await findSession(page.context())).cookie.httpOnly).toBe(true);
  expect(await page.evaluate(() => document.cookie)).toBe("");

  const response = await page.goto("/setup");
  expect(response?.headers()["cache-control"]).toContain("no-store");

  const callback = await page.request.get("/auth/callback", { maxRedirects: 0 });
  expect(callback.headers()["cache-control"]).toContain("no-store");
});

test("a changed session cookie is refused", async ({ page }) => {
  await signInAsPriya(page);
  const { session } = await findSession(page.context());
  const [header, claims, signature] = session.access_token.split(".");
  const someoneElse = { ...JSON.parse(decode(claims)), sub: "someone-else" };
  const forgedToken = [header, encode(JSON.stringify(someoneElse)), signature].join(".");
  await saveSession(page.context(), { ...session, access_token: forgedToken });

  await page.goto("/setup");
  await expect(page).toHaveURL(/\/welcome/);
});

test("an old session is renewed without signing in again", async ({ page }) => {
  await signInAsPriya(page);
  const { session } = await findSession(page.context());
  await saveSession(page.context(), { ...session, expires_at: 1 });

  await page.goto("/setup");
  await expect(page.getByLabel(setup.nameLabel)).toBeVisible();
  const renewed = await findSession(page.context());
  expect(renewed.session.refresh_token).not.toBe(session.refresh_token);
  expect(renewed.cookie.httpOnly).toBe(true);
});

async function findSession(context: BrowserContext) {
  const cookie = (await context.cookies()).find(({ name }) => SESSION_COOKIE.test(name));

  if (!cookie) {
    throw new Error("There is no session cookie");
  }

  return { cookie, session: JSON.parse(decode(cookie.value.replace("base64-", ""))) };
}

async function saveSession(context: BrowserContext, session: object) {
  const { cookie } = await findSession(context);
  await context.addCookies([{ ...cookie, value: `base64-${encode(JSON.stringify(session))}` }]);
}

function decode(text: string) {
  return Buffer.from(text, "base64url").toString();
}

function encode(text: string) {
  return Buffer.from(text).toString("base64url");
}
