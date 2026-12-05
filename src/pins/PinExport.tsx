import type { Pin } from "../data/pin-row";
import { fr } from "../i18n/fr";
import { pinsCsv } from "./export-csv";
import { downloadFile, exportFileName } from "./export-file";
import { pinsGeoJson } from "./export-geojson";
import "./pin-export.css";

type Props = { pins: readonly Pin[]; siteId: string };

export function PinExport({ pins, siteId }: Props) {
  const empty = pins.length === 0;
  return (
    <div className="pin-export">
      <button
        type="button"
        disabled={empty}
        onClick={() =>
          downloadFile(
            pinsCsv(pins),
            "text/csv;charset=utf-8",
            exportFileName(siteId, new Date(), "csv"),
          )
        }
      >
        {fr.export.csv}
      </button>
      <button
        type="button"
        disabled={empty}
        onClick={() =>
          downloadFile(
            pinsGeoJson(pins),
            "application/geo+json",
            exportFileName(siteId, new Date(), "geojson"),
          )
        }
      >
        {fr.export.geoJson}
      </button>
    </div>
  );
}
