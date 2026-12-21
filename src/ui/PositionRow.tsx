import { useState } from "react";
import { useCoordinateFormat } from "../i18n/coordinate-format";
import { text } from "../i18n/text";
import type { Wgs84 } from "../lib/coords";
import { formatPosition } from "../lib/position-format";
import { Icon } from "./Icon";
import { IconButton } from "./IconButton";

/** A sheet's position, in the format chosen, with a button that copies it. */
export function PositionRow({ point }: { point: Wgs84 }) {
  const shown = formatPosition(point, useCoordinateFormat());
  const [copied, setCopied] = useState(false);
  const copy = () => {
    // Refused without a secure page or the diver's leave: the position stays on screen to read.
    void navigator.clipboard.writeText(shown).then(
      () => setCopied(true),
      () => undefined,
    );
  };
  return (
    <li className="sheet-info-row">
      <Icon name="place" />
      <span className="sheet-info-text">
        <span className="visually-hidden">{text.position.label} </span>
        <span className="pin-fact-position number">{shown}</span>
      </span>
      <IconButton
        icon={copied ? "check" : "copy"}
        name={copied ? text.position.copied : text.position.copy}
        onPress={copy}
      />
    </li>
  );
}
