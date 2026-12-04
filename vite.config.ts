import { defineConfig } from "vitest/config";

export default defineConfig({
  // A missing file must answer 404, as on the static host, not the page.
  appType: "mpa",
  test: { include: ["src/**/*.test.ts"] },
});
