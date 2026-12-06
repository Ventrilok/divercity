export function Logo() {
  return (
    <svg className="logo" viewBox="0 0 32 32" width="32" height="32" aria-hidden="true">
      <rect width="32" height="32" rx="8" style={{ fill: "var(--text)" }} />
      <path
        d="M16 6 C16 6 8.5 14 8.5 19 a7.5 7.5 0 0 0 15 0 C23.5 14 16 6 16 6 Z"
        style={{ fill: "var(--accent)" }}
      />
    </svg>
  );
}
