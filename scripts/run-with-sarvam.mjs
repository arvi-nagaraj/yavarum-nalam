// Runs one of the scripts in scripts/sarvam with the real Sarvam, so it uses credits.
// Vite, which Vitest already installs, lets a script import the app's own TypeScript files.

import { runnerImport } from "vite";

const scriptName = process.argv[2];

if (!/^[a-z-]+$/.test(scriptName ?? "")) {
  throw new Error("Name a script, such as translate-phrases");
}

process.env.SARVAM_MODE = "real";

const { module } = await runnerImport(`./scripts/sarvam/${scriptName}.ts`, {
  configFile: false,
  resolve: { tsconfigPaths: true },
});

await module.run();
