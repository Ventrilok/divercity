/** The texts of the measure on the map. */
export const frMeasure = {
  start: "Mesurer",
  label: "Mesure",
  from: "Touchez le point de départ.",
  to: "Touchez le point d'arrivée.",
  finish: "Effacer la mesure",
  flat: (distance: string) => `${distance} en surface`,
  bearing: (out: string, back: string) => `Cap magnétique ${out}, retour ${back}`,
  tooClose: "Points trop proches pour un cap.",
  alongBottom: (distance: string) => `${distance} en suivant le fond`,
  alongBottomReading: "Lecture des profondeurs…",
  alongBottomUnknown:
    "Distance en suivant le fond inconnue\u00a0: une partie du trajet est hors des données.",
  depths: (from: string, to: string) => `De ${from} à ${to} de profondeur`,
  // Short, on the card: its sentences above are for screen readers and the label under the mouse.
  departure: "Départ",
  arrival: "Arrivée",
  surface: "En surface",
  bottom: "En suivant le fond",
  unknown: "inconnue",
  headingOut: "Cap aller",
  headingBack: "Cap retour",
};
