import { roundDepthM } from "../lib/format";
import { SheetTile } from "./SheetTile";

type Props = {
  label: string;
  depthM: number | null;
  /** Said when there is no depth. */
  none: string;
};

/** The depth of a sheet, its unit apart from the number. */
export function DepthTile({ label, depthM, none }: Props) {
  return (
    <SheetTile icon="descending" label={label}>
      {depthM === null ? (
        <span className="sheet-tile-depth sheet-tile-none">{none}</span>
      ) : (
        <span className="sheet-tile-depth number">
          {roundDepthM(depthM)}
          <span className="sheet-tile-unit"> m</span>
        </span>
      )}
    </SheetTile>
  );
}
