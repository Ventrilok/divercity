import { defineConfig } from "@playwright/test";

// No @types/node in the project: declare only what this file reads.
declare const process: { env: { CI?: string } };

const phone = { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true };
const tablet = { viewport: { width: 820, height: 1180 }, isMobile: true, hasTouch: true };
const desktop = { viewport: { width: 1280, height: 800 } };

export default defineConfig({
  testDir: "e2e",
  forbidOnly: !!process.env.CI,
  // French browsers: the scenarios read the French interface.
  use: { baseURL: "http://localhost:4173", browserName: "chromium", locale: "fr-CH" },
  webServer: {
    command: "npm run build && npm run preview -- --port 4173 --strictPort",
    url: "http://localhost:4173",
    reuseExistingServer: true,
  },
  projects: [
    { name: "setup-phone", testMatch: /divers\.setup\.ts/, use: phone },
    { name: "setup-tablet", testMatch: /divers\.setup\.ts/, use: tablet },
    { name: "setup-desktop", testMatch: /divers\.setup\.ts/, use: desktop },
    { name: "phone", testIgnore: /divers\.setup\.ts/, dependencies: ["setup-phone"], use: phone },
    {
      name: "tablet",
      testIgnore: /divers\.setup\.ts/,
      dependencies: ["setup-tablet"],
      use: tablet,
    },
    {
      name: "desktop",
      testIgnore: /divers\.setup\.ts/,
      dependencies: ["setup-desktop"],
      use: desktop,
    },
  ],
});
