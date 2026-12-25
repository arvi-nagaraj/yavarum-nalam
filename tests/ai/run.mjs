// Runs one real Sarvam test: node --env-file=.env.local tests/ai/run.mjs test-papers [--fresh]
// Vite, which Vitest already installs, lets the test import the app's own TypeScript files.

import { runnerImport } from "vite";

const testName = process.argv[2];

if (!/^test-[a-z-]+$/.test(testName ?? "")) {
  throw new Error("Name a test, such as test-papers");
}

const { module } = await runnerImport(`./tests/ai/${testName}.ts`, {
  configFile: false,
  resolve: { tsconfigPaths: true },
});

await module.runTest();
