import type { Browser, BrowserContext } from "@playwright/test";
import type { Language } from "@/shared/languages";

/** As if they had already chosen a language on this phone. */
export async function chooseLanguage(context: BrowserContext, language: Language) {
  await context.addCookies([{ name: "language", value: language, url: "http://localhost:3100" }]);
}

export async function openInEnglish(browser: Browser) {
  const context = await browser.newContext();
  await chooseLanguage(context, "en");

  return context;
}
