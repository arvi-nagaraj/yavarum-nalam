import { defineConfig } from "@playwright/test";

// Its own port, so the tests never use a server that runs the real Sarvam.
// Next.js allows one dev server per project, so stop `npm run dev` before running these.
const TEST_URL = "http://localhost:3100";

export default defineConfig({
  testDir: "tests/pages",
  fullyParallel: true,
  use: { baseURL: TEST_URL, channel: "chrome" },
  projects: [
    { name: "phone", use: { viewport: { width: 390, height: 844 } } },
    { name: "laptop", use: { viewport: { width: 1280, height: 800 } } },
  ],
  webServer: [
    { command: "npm run fake:sarvam", url: "http://127.0.0.1:3101" },
    {
      command: "npm run dev -- --port 3100",
      url: `${TEST_URL}/api/health`,
      env: { SARVAM_MODE: "fake" },
    },
  ],
});
