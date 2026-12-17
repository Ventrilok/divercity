import { saveCoordinateFormat } from "../data/session";
import { setCoordinateFormat, useCoordinateFormat } from "../i18n/coordinate-format";
import { text } from "../i18n/text";
import { COORDINATE_FORMATS, coordinateFormatOf } from "../lib/position-format";
import { ProfileRow } from "../ui/ProfileRow";

// Applies at once and goes with the account, like the language.
export function CoordinateFormatRow() {
  const format = useCoordinateFormat();
  return (
    <ProfileRow label={text.position.format.label} htmlFor="account-coordinate-format">
      <select
        id="account-coordinate-format"
        value={format}
        onChange={(event) => {
          const chosen = coordinateFormatOf(event.target.value);
          setCoordinateFormat(chosen);
          void saveCoordinateFormat(chosen);
        }}
      >
        {COORDINATE_FORMATS.map((code) => (
          <option key={code} value={code}>
            {text.position.format[code]}
          </option>
        ))}
      </select>
    </ProfileRow>
  );
}
