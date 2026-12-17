import type { Pin } from "../data/pin-row";
import { text } from "../i18n/text";
import { pinsCsv } from "./export-csv";
import { downloadFile, exportFileName } from "./export-file";
import { pinsGeoJson } from "./export-geojson";
import "./pin-export.css";

type Props = { pins: readonly Pin[] };

export function PinExport({ pins }: Props) {
  const empty = pins.length === 0;
  return (
    <div className="pin-export">
      <button
        type="button"
        disabled={empty}
        onClick={() =>
          downloadFile(pinsCsv(pins), "text/csv;charset=utf-8", exportFileName(new Date(), "csv"))
        }
      >
        {text.export.csv}
      </button>
      <button
        type="button"
        disabled={empty}
        onClick={() =>
          downloadFile(
            pinsGeoJson(pins),
            "application/geo+json",
            exportFileName(new Date(), "geojson"),
          )
        }
      >
        {text.export.geoJson}
      </button>
    </div>
  );
}
