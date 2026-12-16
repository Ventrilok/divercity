# Clean code

These rules apply to the whole repository. ESLint checks the numeric limits.

## Size and complexity

- A file: 200 lines at most. A function: 50 lines at most.
- Cyclomatic complexity of 10 at most, 3 levels of nesting, 4 parameters.
- A file does one thing. If its name needs an "and", split it.

## Simplicity

- Write the code for today's need. No parameter, option or interface for an assumed need.
- Prefer three repeated lines to a premature abstraction. Factor out at the third use.
- Prefer a pure function to a class, and plain data to a configurable object.
- No dead code, no commented-out code, no `TODO` without a ticket.

## Readability

- Names state the intent: `distanceAlongBottom`, not `calc2`.
- No `any`, no `as` to work around typing. If the type is wrong, fix the type.
- A comment explains why, never what the line does.
- Business values have a name and a unit: `lakeLevelM`, `depthM`, `bearingDeg`.

## Modularity

- A feature lives in its own folder and does not import the contents of another feature folder.
- Code shared between features goes in `src/lib/`, with no dependency on React, MapLibre or Supabase.
- External dependencies are isolated: MapLibre in `src/map/`, Supabase in `src/data/`.

## When a rule blocks

Split, simplify or rename. Do not disable the rule. If it really seems unsuitable,
explain why in the pull request and let the owner decide.
