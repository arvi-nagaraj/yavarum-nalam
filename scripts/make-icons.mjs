// Draws the small kolam as the browser tab icon and the iPhone home screen icon.
// Run it after changing the kolam or the header colours, with: npm run icons

import { writeFile } from "node:fs/promises";
import { chromium } from "@playwright/test";
import { KOLAM_MARK_LINE } from "../shared/kolam-mark-line.ts";
import { themeColors } from "../shared/theme-colors.ts";

// A smaller icon needs a thicker line and less space around it, or the loops disappear.
const TAB_ICONS = [
  { size: 16, lineWidth: 11, reach: 66 },
  { size: 32, lineWidth: 9, reach: 68 },
  { size: 48, lineWidth: 8, reach: 70 },
];
// iPhones round the corners themselves.
const PHONE_ICON = { size: 180, lineWidth: 7, reach: 84, hasSquareCorners: true };

const ICO_HEADER_BYTES = 6;
const ICO_ENTRY_BYTES = 16;

const browser = await chromium.launch({ channel: "chrome" });
const page = await browser.newPage();

const tabImages = [];
for (const icon of TAB_ICONS) {
  tabImages.push({ size: icon.size, image: await drawIcon(icon) });
}

await writeFile("app/favicon.ico", joinAsIco(tabImages));
await writeFile("app/apple-icon.png", await drawIcon(PHONE_ICON));
await browser.close();

async function drawIcon({ size, lineWidth, reach, hasSquareCorners = false }) {
  const { header, "on-header": lineColor } = themeColors.light;
  const width = reach * 2;
  const corner = hasSquareCorners ? 0 : reach * 0.42;

  await page.setViewportSize({ width: size, height: size });
  await page.setContent(`
    <body style="margin: 0">
      <svg style="display: block" width="${size}" height="${size}"
        viewBox="${-reach} ${-reach} ${width} ${width}">
        <rect x="${-reach}" y="${-reach}" width="${width}" height="${width}" rx="${corner}"
          fill="${header}" />
        <path d="${KOLAM_MARK_LINE}" fill="none" stroke="${lineColor}"
          stroke-width="${lineWidth}" stroke-linejoin="round" />
      </svg>
    </body>`);

  return page.screenshot({ omitBackground: true });
}

/** An .ico file is a short list of sizes, followed by the PNG images themselves. */
function joinAsIco(images) {
  const header = Buffer.alloc(ICO_HEADER_BYTES);
  header.writeUInt16LE(1, 2);
  header.writeUInt16LE(images.length, 4);

  let imageStart = ICO_HEADER_BYTES + ICO_ENTRY_BYTES * images.length;
  const entries = images.map(({ size, image }) => {
    const entry = Buffer.alloc(ICO_ENTRY_BYTES);
    entry.writeUInt8(size, 0);
    entry.writeUInt8(size, 1);
    entry.writeUInt16LE(1, 4);
    entry.writeUInt16LE(32, 6);
    entry.writeUInt32LE(image.length, 8);
    entry.writeUInt32LE(imageStart, 12);
    imageStart += image.length;

    return entry;
  });

  return Buffer.concat([header, ...entries, ...images.map(({ image }) => image)]);
}
