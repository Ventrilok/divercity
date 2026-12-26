import type { ReactNode } from "react";

/** A titled part of a sheet, its lines grouped in a card. */
export function SheetSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="sheet-section">
      <h4>{title}</h4>
      <div className="sheet-card">{children}</div>
    </section>
  );
}
