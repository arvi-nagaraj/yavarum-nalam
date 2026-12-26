import { defineConfig } from "@playwright/test";

// Its own port, so the tests never use a server that runs the real Sarvam.
// Next.js allows one dev server per project, so stop `npm run dev` before running these.
const TEST_URL = "http://localhost:3100";
const FAKE_SUPABASE_URL = "http://127.0.0.1:3102";

export default defineConfig({
  testDir: "tests/pages",
  fullyParallel: true,
  // The first visit to each page waits while the dev server builds it.
  timeout: 60_000,
  expect: { timeout: 15_000 },
  use: {
    baseURL: TEST_URL,
    channel: "chrome",
    // Chrome's pretend microphone, already allowed.
    permissions: ["microphone"],
    launchOptions: {
      args: ["--use-fake-device-for-media-stream", "--use-fake-ui-for-media-stream"],
    },
  },
  projects: [
    { name: "phone", use: { viewport: { width: 390, height: 844 } } },
    { name: "laptop", use: { viewport: { width: 1280, height: 800 } } },
  ],
  webServer: [
    { command: "npm run fake:sarvam", url: "http://127.0.0.1:3101" },
    { command: "node tests/fakes/run-fake-supabase.mjs", url: FAKE_SUPABASE_URL },
    {
      command: "npm run dev -- --port 3100",
      url: `${TEST_URL}/api/health`,
      // These win over .env.local, so tests never reach the real Sarvam or Supabase.
      env: {
        SARVAM_MODE: "fake",
        // The stand-in signs in with Google, whatever .env.local says.
        SIGN_IN_MODE: "google",
        NEXT_PUBLIC_SUPABASE_URL: FAKE_SUPABASE_URL,
        NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "no-key",
      },
    },
  ],
});
