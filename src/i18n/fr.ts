export const fr = {
  attribution: "Source : Office fédéral de topographie swisstopo",
  readout: {
    label: "Lecture de la profondeur",
    depth: "Profondeur",
    coordinates: "LV95",
    noDepth: "—",
    hint: "Survolez ou touchez la carte pour lire la profondeur.",
  },
  views: {
    legend: "Vue",
    bathymetry: "Bathymétrie",
    aerial: "Photo aérienne",
    national: "Carte nationale",
  },
  // MapLibre's own texts, passed to the map as its locale.
  mapLibre: {
    "Map.Title": "Carte",
    "NavigationControl.ZoomIn": "Zoom avant",
    "NavigationControl.ZoomOut": "Zoom arrière",
    "NavigationControl.ResetBearing": "Glisser pour tourner la carte, cliquer pour revenir au nord",
  },
} as const;
