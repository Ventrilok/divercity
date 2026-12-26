/** The texts of the measure on the map. */
export const enMeasure = {
  start: "Measure",
  label: "Measurement",
  from: "Tap the starting point.",
  to: "Tap the end point.",
  finish: "Clear the measurement",
  flat: (distance: string) => `${distance} on the surface`,
  bearing: (out: string, back: string) => `Magnetic bearing ${out}, return ${back}`,
  tooClose: "Points too close for a bearing.",
  alongBottom: (distance: string) => `${distance} along the bottom`,
  alongBottomReading: "Reading depths…",
  alongBottomUnknown: "Length along the bottom unknown: part of the route is outside the data.",
  depths: (from: string, to: string) => `From ${from} to ${to} deep`,
  // Short, on the card: its sentences above are for screen readers and the label under the mouse.
  departure: "Start",
  arrival: "End",
  surface: "On the surface",
  bottom: "Along the bottom",
  unknown: "unknown",
  headingOut: "Bearing out",
  headingBack: "Bearing back",
};
