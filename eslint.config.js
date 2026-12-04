import js from "@eslint/js";
import prettier from "eslint-config-prettier";
import tseslint from "typescript-eslint";

const SUPABASE = {
  group: ["@supabase/supabase-js", "@supabase/supabase-js/**"],
  message: "Only src/data/ talks to Supabase. Call a function from src/data/ instead.",
};
const MAP_LIBRARIES = {
  group: [
    "maplibre-gl",
    "maplibre-gl/**",
    "react-map-gl",
    "react-map-gl/**",
    "pmtiles",
    "pmtiles/**",
  ],
  message: "Only src/map/ talks to the map libraries. Use a component or hook from src/map/.",
};

export default tseslint.config(
  { ignores: ["dist", "coverage", "node_modules", "pipeline", "data", ".venv"] },
  js.configs.recommended,
  ...tseslint.configs.strict,
  {
    files: ["src/**/*.{ts,tsx}"],
    rules: {
      // Size and complexity limits: split the file or the function, never disable the rule.
      "max-lines": ["error", { max: 200, skipBlankLines: true, skipComments: true }],
      "max-lines-per-function": ["error", { max: 50, skipBlankLines: true, skipComments: true }],
      complexity: ["error", 10],
      "max-depth": ["error", 3],
      "max-params": ["error", 4],
      // External dependencies stay behind one folder each.
      "no-restricted-imports": ["error", { patterns: [SUPABASE, MAP_LIBRARIES] }],
    },
  },
  {
    files: ["src/data/**/*.{ts,tsx}"],
    rules: { "no-restricted-imports": ["error", { patterns: [MAP_LIBRARIES] }] },
  },
  {
    files: ["src/map/**/*.{ts,tsx}"],
    rules: { "no-restricted-imports": ["error", { patterns: [SUPABASE] }] },
  },
  {
    // A test file groups many cases in one describe block.
    files: ["**/*.test.{ts,tsx}"],
    rules: { "max-lines-per-function": "off" },
  },
  prettier,
);
