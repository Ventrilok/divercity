// German punctuation: no space before ":" or "?", Swiss quotation marks «» with no space inside. U+00A0
// (written \u00a0) only keeps a number on the line of its unit.
import { deAbout } from "./de-about";
import { deAuth } from "./de-auth";
import { deContact } from "./de-contact";
import { deLegal } from "./de-legal";
import { dePinsPage } from "./de-pins-page";
import { dePosition } from "./de-position";
import { deScreens } from "./de-screens";
import { deShell } from "./de-shell";
import { deSites } from "./de-sites";
import type { fr } from "./fr";
import type { Texts } from "./texts";

export const de: Texts<typeof fr> = {
  attribution: "Quelle: Bundesamt für Landestopografie swisstopo",
  readout: {
    label: "Tiefenanzeige",
    depth: "Tiefe",
    noDepth: "—",
    hint: "Bewegen Sie die Maus über die Karte oder tippen Sie darauf, um die Tiefe abzulesen.",
  },
  appName: "DiverCity",
  map: {
    title: "Karte der Seen",
    // A round marker holding the pins that would overlap on screen.
    group: (count: number) => `${count} Pins, vergrössern`,
  },
  // « + Hinzufügen » in the map's tools, and the choices of its menu.
  add: { button: "Hinzufügen", pin: "Pin", site: "Tauchplatz" },
  theme: {
    label: (current: string) => `Design: ${current}`,
    heading: "Design",
    choices: { auto: "Automatisch", light: "Hell", dark: "Dunkel" },
  },
  views: {
    legend: "Ansicht",
    bathymetry: "Bathymetrie",
    aerial: "Luftbild",
    national: "Landeskarte",
    layers: "Kartenebenen",
  },
  ...deAuth,
  ...deContact,
  ...deAbout,
  ...deLegal,
  ...dePinsPage,
  ...dePosition,
  ...deScreens,
  ...deShell,
  ...deSites,
  pins: {
    title: "Pins",
    close: "Schliessen",
    openSheet: "Details anzeigen",
    move: "Verschieben",
    depthLabel: "Tiefe",
    loading: "Pins werden geladen…",
    empty: "Noch keine Pins.",
    noMatch: "Kein Pin entspricht den Filtern.",
    loadFailed: "Die Pins konnten nicht geladen werden.",
    retry: "Erneut versuchen",
    noDepth: "Tiefe nicht angegeben",
    add: "Pin hinzufügen",
    edit: "Bearbeiten",
    remove: "Löschen",
    signInToEdit: "Melden Sie sich an, um Pins hinzuzufügen oder zu bearbeiten.",
    finishEditing: "Speichern Sie zuerst die laufende Eingabe oder brechen Sie sie ab.",
    modified: (day: string, author: string | null) =>
      author ? `Geändert am ${day} von ${author}` : `Geändert am ${day}`,
  },
  links: { missing: "Dieser Pin existiert nicht oder wurde gelöscht." },
  // Under a sheet's icons on a touch screen, with « measure.start »: short, as five stand side by side.
  sheetWords: { edit: "Ändern", move: "Bewegen", link: "Link", remove: "Löschen" },
  share: {
    button: "Link kopieren",
    copied: "Link kopiert.",
    copyThis: "Kopieren Sie diesen Link:",
  },
  deletion: {
    confirm: "Diesen Pin löschen?",
    remove: "Löschen",
    keep: "Behalten",
    myDeletions: "Von mir gelöscht",
    restore: "Wiederherstellen",
    restoreNamed: (name: string) => `${name} wiederherstellen`,
    removed: "Pin gelöscht. Sie können ihn unter «Von mir gelöscht» wiederherstellen.",
    changed: "Dieser Pin wurde inzwischen geändert. Prüfen Sie ihn, bevor Sie es erneut versuchen.",
    siteGone:
      "Der Tauchplatz dieses Pins wurde gelöscht: Der Pin kann nicht wiederhergestellt werden.",
    // Its site's entry moved more than 1 km away while the pin was deleted.
    tooFar:
      "Der Einstieg seines Tauchplatzes liegt jetzt mehr als 1\u00a0km von diesem Pin entfernt: Er kann nicht wiederhergestellt werden.",
  },
  // The menu a right click or a long press opens on the map or on a pin.
  mapMenu: {
    pointLabel: "Aktionen für diesen Punkt",
    pinLabel: (name: string) => `Aktionen für «${name}»`,
    measureFrom: "Von hier messen",
    sharePlace: "Diesen Ort teilen",
    share: "Teilen",
    // The title handed to the system share sheet with the link of a place.
    shareTitle: "DiverCity",
  },
  measure: {
    start: "Messen",
    label: "Messung",
    from: "Tippen Sie auf den Startpunkt.",
    to: "Tippen Sie auf den Endpunkt.",
    again: "Tippen Sie auf die Karte, um neu zu beginnen.",
    finish: "Messung löschen",
    flat: (distance: string) => `${distance} horizontal`,
    bearing: (out: string, back: string) => `Magnetkurs ${out}, Rückkurs ${back}`,
    tooClose: "Punkte zu nah für einen Kurs.",
    alongBottom: (distance: string) => `${distance} entlang dem Grund`,
    alongBottomReading: "Tiefen werden abgelesen…",
    alongBottomUnknown:
      "Länge entlang dem Grund unbekannt: Ein Teil der Strecke liegt ausserhalb der Daten.",
    depths: (from: string, to: string) => `Von ${from} bis ${to} Tiefe`,
  },
  editor: {
    newTitle: "Neuer Pin",
    editTitle: "Pin bearbeiten",
    move: "Verschieben",
    moveCancel: "Verschieben abbrechen",
    // While the point follows the map, under the pin fixed at its centre.
    follow: "Ziehen Sie die Karte, bis die Spitze an der richtigen Stelle liegt.",
    cancel: "Abbrechen",
    name: "Name",
    type: "Typ",
    chooseType: "Typ wählen",
    typeMissing: "Wählen Sie einen Typ.",
    depth: "Tiefe (m)",
    depthFormat: "Von 0,1 bis 999,9, auf eine Dezimalstelle.",
    depthSource: "Herkunft der Tiefe",
    model: "Von der Karte abgelesen",
    measured: "Beim Tauchen gemessen",
    note: "Notiz",
    site: "Tauchplatz",
    chooseSite: "Tauchplatz wählen",
    noSite:
      "Kein Tauchplatz im Umkreis von 1\u00a0km. Schliessen Sie das Formular, dann «+ Hinzufügen» › «Tauchplatz».",
    // The pin's site lies more than 1 km away, as after the pin moved: the database would refuse it.
    siteTooFar:
      "Dieser Tauchplatz liegt mehr als 1\u00a0km vom Pin entfernt: Verschieben Sie den Pin oder wählen Sie einen näheren Tauchplatz.",
    // The pin's site while the list of sites does not hold it (not read yet, or created by someone since).
    currentSite: "Aktueller Tauchplatz",
    save: "Speichern",
    refused:
      "Prüfen Sie den Namen (1 bis 80 Zeichen, ohne unsichtbare Zeichen), die Notiz (höchstens 2000 Zeichen) und dass der Pin weniger als 1\u00a0km von seinem Tauchplatz entfernt ist.",
    limited: "Zu viele Änderungen in kurzer Zeit. Versuchen Sie es in einigen Minuten erneut.",
    signedOut:
      "Ihre Sitzung ist abgelaufen. Melden Sie sich erneut an und speichern Sie dann noch einmal.",
    failed: "Speichern nicht möglich. Versuchen Sie es später erneut.",
    siteGone: "Dieser Tauchplatz wurde inzwischen gelöscht. Wählen Sie einen anderen.",
    changed: (fields: string) =>
      `Jemand hat diesen Pin geändert, während Sie ihn bearbeitet haben${fields ? ` (${fields})` : ""}. Ihre Eingabe bleibt erhalten: «Speichern» ersetzt die andere Version, «Abbrechen» zeigt sie an.`,
    deletedMeanwhile:
      "Dieser Pin wurde inzwischen gelöscht: Ihre Eingabe kann nicht mehr gespeichert werden.",
    fieldNames: {
      name: "Name",
      type: "Typ",
      position: "Position",
      depth: "Tiefe",
      note: "Notiz",
    },
  },
  filters: {
    legend: "Typen",
    type: "Typ",
    all: "Alle",
    none: "Keine",
    some: (count: number) => `${count} Typen`,
    checkAll: "Alle auswählen",
    uncheckAll: "Alle abwählen",
  },
  export: {
    csv: "Als CSV exportieren",
    geoJson: "Als GeoJSON exportieren",
    modelSource: "Von der Karte abgelesen (swissBATHY3D, swisstopo)",
    measuredSource: "Beim Tauchen gemessen",
    attribution: "Tiefen «model»: Quelle: Bundesamt für Landestopografie swisstopo (swissBATHY3D)",
  },
  depthSources: {
    model: "geschätzt",
    measured: "beim Tauchen gemessen",
  },
  depthSourceWords: { model: "Geschätzt", measured: "Gemessen" },
  pinTypes: {
    wreck: "Wrack",
    structure: "Bauwerk",
    statue: "Statue",
    relief: "Relief",
    fauna_flora: "Fauna und Flora",
    landmark: "Orientierungspunkt",
    hazard: "Gefahr",
    other: "Sonstiges",
  },
  // MapLibre's own texts, passed to the map as its locale.
  mapLibre: {
    "Map.Title": "Karte",
    "NavigationControl.ZoomIn": "Vergrössern",
    "NavigationControl.ZoomOut": "Verkleinern",
    "NavigationControl.ResetBearing":
      "Ziehen, um die Karte zu drehen, klicken, um nach Norden auszurichten",
    "GeolocateControl.FindMyLocation": "Meinen Standort anzeigen",
  },
  locate: {
    unavailable:
      "Standort nicht verfügbar. Erlauben Sie die Ortung für diese Website in den Browser-Einstellungen.",
    notFound: "Standort nicht gefunden, versuchen Sie es im Freien erneut.",
    dismiss: "OK",
  },
};
