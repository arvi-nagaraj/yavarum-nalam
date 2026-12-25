// Stops hard-coded colours. Fails when a colour is written anywhere except docs/design/tokens.json.
// Run it with: npm run check:colors

import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { extname, join } from "node:path";

const CHECKED_FOLDERS = ["app", "components", "hooks", "server", "shared", "styles"];
const CHECKED_ENDINGS = [".ts", ".tsx", ".js", ".jsx", ".mjs", ".css", ".svg", ".html"];

// These are built from docs/design/tokens.json, so they are the only files that may hold colours.
const GENERATED_FILES = ["styles/tokens.css", "shared/theme-colors.ts"];

const TAILWIND_COLORS =
  "slate|gray|zinc|neutral|stone|mauve|olive|mist|taupe|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose";
const COLOR_NAMES =
  "white|black|red|green|blue|gray|grey|yellow|orange|purple|pink|brown|silver|gold|navy|teal|maroon|olive|lime|aqua|cyan|magenta|beige|ivory|crimson|coral|salmon|tomato|khaki|indigo|violet|turquoise|whitesmoke|gainsboro|lightgray|lightgrey|darkgray|darkgrey|darkgreen|seagreen";

const RULES = [
  {
    message: "Raw colour code",
    // Skips page links such as href="#add".
    pattern: /(?<!href=["'{`]*)(?<![\w&/])#(?:[\da-f]{8}|[\da-f]{6}|[\da-f]{3,4})(?![\w-])/gi,
  },
  {
    message: "Raw colour function",
    pattern: /\b(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch)\(/gi,
  },
  {
    message: "Colour name",
    pattern: new RegExp(
      `(?:color|background|border|outline|fill|stroke|shadow)[\\w-]*["']?\\s*[:=]\\s*\\{?["'\`]?[^;,"'\`\\n]*\\b(?:${COLOR_NAMES})\\b(?!-)`,
      "gi",
    ),
  },
  {
    message: "Tailwind's own colour",
    pattern: new RegExp(`-(?:(?:${TAILWIND_COLORS})-\\d{2,3}|white|black)\\b`, "g"),
  },
  {
    message: "A shade. Use a role, such as action or ink",
    pattern: /\b(?:neem|turmeric)-\d{2,3}\b/g,
  },
];

function listFiles(folder) {
  if (!existsSync(folder)) {
    return [];
  }

  return readdirSync(folder).flatMap((name) => {
    const filePath = join(folder, name);
    return statSync(filePath).isDirectory() ? listFiles(filePath) : [filePath];
  });
}

// Blanks out comments but keeps the line breaks, so line numbers stay right.
function hideComments(text) {
  const keepLineBreaks = (comment) => comment.replace(/[^\n]/g, " ");
  return text
    .replace(/\/\*[\s\S]*?\*\//g, keepLineBreaks)
    .replace(/(?<=^|\s)\/\/.*$/gm, keepLineBreaks);
}

const problems = [];

for (const filePath of CHECKED_FOLDERS.flatMap(listFiles)) {
  const normalPath = filePath.replaceAll("\\", "/");

  if (GENERATED_FILES.includes(normalPath) || !CHECKED_ENDINGS.includes(extname(filePath))) {
    continue;
  }

  const lines = hideComments(readFileSync(filePath, "utf8")).split("\n");

  lines.forEach((line, lineIndex) => {
    for (const rule of RULES) {
      for (const match of line.matchAll(rule.pattern)) {
        problems.push(`${normalPath}:${lineIndex + 1}  ${rule.message}: ${match[0].trim()}`);
      }
    }
  });
}

if (problems.length > 0) {
  console.error(problems.join("\n"));
  console.error(
    `\n${problems.length} hard-coded colours. Use a token from docs/design/tokens.json.`,
  );
  process.exitCode = 1;
} else {
  console.log("No hard-coded colours.");
}
