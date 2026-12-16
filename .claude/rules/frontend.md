---
paths:
  - "src/**/*.ts"
  - "src/**/*.tsx"
---

# Front end (React, TypeScript)

- Function components only. One component per file, named like the file.
- A component displays. Computation goes in `src/lib/`, data access in `src/data/`.
- Local state with `useState`. No global state library until a real need requires it.
- No `useEffect` to derive a value: compute it during render.
- Displayed text comes from `src/i18n/`. No French string in a component.
- The site is responsive: every screen works on phone, tablet and desktop.
  - Desktop: map on the left, pin panel on the right.
  - Tablet: full-screen map, collapsible panel.
  - Phone: full-screen map, panel as a drawer from the bottom, touch targets of at least 44 px.
- Accessibility: every control has a label, keyboard focus is visible, forms use `<label>`.
- Any text coming from a user is displayed as text, never injected as HTML.
