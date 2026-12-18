import { savePreference } from "../data/session";
import { setCoordinateFormat, useCoordinateFormat } from "../i18n/coordinate-format";
import { text } from "../i18n/text";
import { COORDINATE_FORMATS, formatPosition } from "../lib/position-format";
import { ChoiceRow } from "../ui/ChoiceRow";

type CoordinateFormatRowProps = { open: boolean; onOpenChange: (open: boolean) => void };

// Each format shows the same place, so the diver sees the notation before choosing it.
const EXAMPLE = { lat: 46.95239, lon: 6.87377 };

// Applies at once and goes with the account, like the language.
export function CoordinateFormatRow({ open, onOpenChange }: CoordinateFormatRowProps) {
  const format = useCoordinateFormat();
  const options = COORDINATE_FORMATS.map((code) => ({
    value: code,
    label: text.position.format[code],
    detail: formatPosition(EXAMPLE, code),
  }));
  return (
    <ChoiceRow
      id="coordinate-format"
      label={text.position.format.label}
      options={options}
      value={format}
      open={open}
      onOpenChange={onOpenChange}
      onChoose={(chosen) => {
        setCoordinateFormat(chosen);
        void savePreference({ coordinate_format: chosen });
      }}
    />
  );
}
