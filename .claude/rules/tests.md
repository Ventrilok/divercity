---
paths:
  - "**/*.test.ts"
  - "**/*.test.tsx"
  - "e2e/**"
  - "pipeline/test_*.py"
---

# Tests

- A test checks a behaviour, not an implementation. Its name describes that behaviour.
- The test file sits next to the tested file: `coords.ts`, `coords.test.ts`.
- The functions in `src/lib/` are tested with verifiable reference values.
- No mocking of Supabase in unit tests: test the pure logic, and cover data access
  with an end-to-end test.
- Each step of the plan adds a Playwright test of its verifiable result, run on three screen sizes:
  phone, tablet and desktop.
- A failing test is fixed or discussed. It is not disabled, and it is not silently deleted.
