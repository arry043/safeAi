import { defineConfig } from "@playwright/test";

const baseURL = "http://127.0.0.1:3177";
export default defineConfig({
  testDir: "tests/e2e",
  workers: 2,
  reporter: "list",
  use: { baseURL, trace: "retain-on-failure" },
  projects: (["chromium", "firefox", "webkit"] as const).map((browserName) => ({
    name: browserName,
    use: { browserName },
  })),
  webServer: {
    command: "npm run start -- --hostname 127.0.0.1 --port 3177",
    url: baseURL,
    reuseExistingServer: false,
  },
});
