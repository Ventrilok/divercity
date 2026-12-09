export function Logo() {
  return (
    <svg className="logo" viewBox="0 0 28 28" width="32" height="32" aria-hidden="true">
      <circle cx="14" cy="14" r="13" style={{ fill: "var(--logo-disc)" }} />
      <path
        d="M5 11 C9 8 12 14 16 11 S21 9 23 11 M5 16 C9 13 12 19 16 16 S21 14 23 16"
        style={{ fill: "none", stroke: "var(--logo-wave)", strokeWidth: 1.6 }}
      />
    </svg>
  );
}
