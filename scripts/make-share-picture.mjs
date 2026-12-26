// Draws the picture that WhatsApp and other apps show beside a shared link. It has no family's name.
// Run it after changing the kolam, the colours or these words, with: npm run share-picture

import { writeFile } from "node:fs/promises";
import { chromium } from "@playwright/test";
import { runnerImport } from "vite";
import { KOLAM_MARK_LINE } from "../shared/kolam-mark-line.ts";
import { themeColors } from "../shared/theme-colors.ts";

const PICTURE_SIZE = { width: 1200, height: 630 };
const FONTS =
  "https://fonts.googleapis.com/css2?family=Hind+Madurai:wght@400&family=Tiro+Tamil&display=block";

// Vite lets a script import the app's own words.
const { module } = await runnerImport("./shared/phrases/en.ts", {
  configFile: false,
  resolve: { tsconfigPaths: true },
});
const { app, search } = module.phrases;
const { header, "on-header": lightText, "on-header-muted": mutedText } = themeColors.light;

const browser = await chromium.launch({ channel: "chrome" });
const page = await browser.newPage({ viewport: PICTURE_SIZE });

await page.setContent(
  `<link rel="stylesheet" href="${FONTS}" />
  <body style="margin: 0; height: 630px; box-sizing: border-box; padding: 0 80px; display: flex;
    align-items: center; gap: 72px; background: ${header}; color: ${lightText}">
    <svg width="300" height="300" viewBox="-60 -60 120 120" style="flex: none">
      <path d="${KOLAM_MARK_LINE}" fill="none" stroke="${lightText}" stroke-width="5"
        stroke-linejoin="round" />
    </svg>
    <div>
      <div style="font: 84px/1.15 'Tiro Tamil'">${app.name}</div>
      <div lang="ta" style="font: 56px/1.5 'Tiro Tamil'">${app.nameInTamil}</div>
      <div style="font: 38px/1.35 'Hind Madurai'; margin-top: 28px; text-wrap: balance; color: ${mutedText}">
        ${search.landingTitle}
      </div>
    </div>
  </body>`,
  { waitUntil: "networkidle" },
);
await page.evaluate(() => document.fonts.ready);

await writeFile("public/share-picture.png", await page.screenshot());
await browser.close();
