import type { Pin } from "../data/pin-row";
import { fr } from "../i18n/fr";
import { formatDay } from "../lib/format";
import { depthText } from "./depth-text";
import { PinBadge } from "./PinBadge";
import { PIN_TYPE_LABELS } from "./pin-types";
import "./pins-table.css";

/** The site's pins a line each: name and type, depth and where it comes from, last change and by whom. */
export function PinsTable({ pins }: { pins: readonly Pin[] }) {
  const { columns, source, by } = fr.pinsPage;
  return (
    <table className="pins-table">
      <thead>
        <tr>
          <th scope="col">{columns.name}</th>
          <th scope="col">{columns.depth}</th>
          <th scope="col">{columns.updated}</th>
        </tr>
      </thead>
      <tbody>
        {pins.map((pin) => (
          <tr key={pin.id}>
            <td className="pins-table-name">
              <div>
                <PinBadge type={pin.type} />
                <span>
                  <strong>{pin.name}</strong>
                  <span className="pins-table-detail">{PIN_TYPE_LABELS[pin.type]}</span>
                </span>
              </div>
            </td>
            <td>
              <span className={pin.depthM === null ? "pins-table-detail" : "number"}>
                {depthText(pin)}
              </span>
              {pin.depthSource && (
                <span className="pins-table-detail">{source[pin.depthSource]}</span>
              )}
            </td>
            <td>
              {formatDay(pin.updatedAt)}
              {pin.authorName && <span className="pins-table-detail">{by(pin.authorName)}</span>}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
