import { defineConfig, devices } from "@playwright/test";

const PORT = 3217;

/** Runs against the real static export. Build first: `npm run build`. */
export default defineConfig({
  testDir: "./tests/e2e",
  forbidOnly: !!process.env.CI,
  // One server holds the service worker "revision" switch, so run serially.
  workers: 1,
  reporter: [["list"]],
  use: { baseURL: `http://localhost:${PORT}`, trace: "retain-on-failure" },
  projects: [{ name: "phone", use: { ...devices["Pixel 7"] } }],
  webServer: {
    command: "node scripts/serve.mjs",
    url: `http://localhost:${PORT}`,
    env: { PORT: String(PORT), E2E: "1" },
    reuseExistingServer: false,
  },
});
