import { defineConfig } from "vitest/config";

export default defineConfig({
  // A missing file must answer 404, as on the static host, not the page.
  appType: "mpa",
  // Stylesheets are read as text by the tests that check the colour tokens.
  test: { include: ["src/**/*.test.ts"], css: { include: [/\.css/] } },
});
