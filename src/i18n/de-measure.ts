/** The texts of the measure on the map. */
export const deMeasure = {
  start: "Messen",
  label: "Messung",
  from: "Tippen Sie auf den Startpunkt.",
  to: "Tippen Sie auf den Endpunkt.",
  finish: "Messung löschen",
  flat: (distance: string) => `${distance} an der Oberfläche`,
  bearing: (out: string, back: string) => `Magnetkurs ${out}, Rückkurs ${back}`,
  tooClose: "Punkte zu nah für einen Kurs.",
  alongBottom: (distance: string) => `${distance} entlang dem Grund`,
  alongBottomReading: "Tiefen werden abgelesen…",
  alongBottomUnknown:
    "Länge entlang dem Grund unbekannt: Ein Teil der Strecke liegt ausserhalb der Daten.",
  depths: (from: string, to: string) => `Von ${from} bis ${to} Tiefe`,
  // Short, on the card: its sentences above are for screen readers and the label under the mouse.
  departure: "Start",
  arrival: "Ziel",
  surface: "Oberfläche",
  bottom: "Entlang dem Grund",
  unknown: "unbekannt",
  headingOut: "Hinkurs",
  headingBack: "Rückkurs",
};
