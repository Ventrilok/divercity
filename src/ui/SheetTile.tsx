import type { ReactNode } from "react";
import { Icon } from "./Icon";
import type { IconName } from "./icon-paths";

type Props = { icon: IconName; label: string; children: ReactNode };

/** One of the two key facts of a sheet: a small icon and a label above its value. */
export function SheetTile({ icon, label, children }: Props) {
  return (
    <div className="sheet-card sheet-tile">
      <span className="sheet-tile-label">
        <Icon name={icon} />
        {label}
      </span>{" "}
      {children}
    </div>
  );
}
