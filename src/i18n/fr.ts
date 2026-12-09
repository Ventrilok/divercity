// French punctuation: U+00A0 (written \u00a0) keeps ":", "?", "«" and "»" on the line of their word.
import { frAbout } from "./fr-about";
import { frAuth } from "./fr-auth";
import { frContact } from "./fr-contact";
import { frPinsPage } from "./fr-pins-page";
import { frScreens } from "./fr-screens";
import { frShell } from "./fr-shell";

export const fr = {
  attribution: "Source\u00a0: Office fédéral de topographie swisstopo",
  readout: {
    label: "Lecture de la profondeur",
    depth: "Profondeur",
    coordinates: "LV95",
    noDepth: "—",
    hint: "Survolez ou touchez la carte pour lire la profondeur.",
  },
  appName: "DiverCity",
  site: { name: "Boudry plage", lake: "Lac de Neuchâtel" },
  language: { button: "FR", label: "Langue\u00a0: FR", french: "Français" },
  theme: {
    label: (current: string) => `Thème\u00a0: ${current}`,
    heading: "Thème",
    choices: { auto: "Automatique", light: "Clair", dark: "Sombre" },
  },
  views: {
    legend: "Vue",
    bathymetry: "Bathymétrie",
    aerial: "Photo aérienne",
    national: "Carte nationale",
    layers: "Couches de la carte",
  },
  ...frAuth,
  ...frContact,
  ...frAbout,
  ...frPinsPage,
  ...frScreens,
  ...frShell,
  pins: {
    title: "Épingles",
    toggle: (count: number) => (count === 1 ? "1 épingle" : `${count} épingles`),
    seeAll: (count: number) => (count === 1 ? "Voir l'épingle" : `Voir les ${count} épingles`),
    move: "Déplacer",
    more: "Autres actions",
    depthLabel: "Profondeur",
    approxSign: "≈",
    approxLegend: "profondeur lue sur la carte",
    loading: "Chargement des épingles…",
    empty: "Aucune épingle pour l'instant.",
    noMatch: "Aucune épingle ne correspond aux filtres.",
    loadFailed: "Les épingles n'ont pas pu être chargées.",
    retry: "Réessayer",
    noDepth: "Profondeur non renseignée",
    add: "Ajouter une épingle",
    edit: "Modifier",
    remove: "Supprimer",
    signInToEdit: "Connectez-vous pour ajouter ou modifier des épingles.",
    finishEditing: "Enregistrez ou annulez d'abord la saisie en cours.",
    position: "Position (LV95)",
    modified: (day: string, author: string | null) =>
      author ? `Modifiée le ${day} par ${author}` : `Modifiée le ${day}`,
  },
  links: { missing: "Cette épingle n'existe pas ou a été supprimée." },
  share: {
    button: "Copier le lien",
    short: "Lien",
    copied: "Lien copié.",
    copyThis: "Copiez ce lien\u00a0:",
  },
  deletion: {
    confirm: "Supprimer cette épingle\u00a0?",
    remove: "Supprimer",
    keep: "Garder",
    myDeletions: "Mes suppressions",
    restore: "Remettre en ligne",
    restoreNamed: (name: string) => `Remettre en ligne ${name}`,
    removed:
      "Épingle supprimée. Vous pouvez la remettre en ligne depuis «\u00a0Mes suppressions\u00a0».",
    changed: "Cette épingle a changé entre-temps. Vérifiez-la avant de recommencer.",
  },
  // The menu a right click or a long press opens on the map or on a pin.
  mapMenu: {
    pointLabel: "Actions sur ce point",
    pinLabel: (name: string) => `Actions sur «\u00a0${name}\u00a0»`,
    measureFrom: "Mesurer depuis ici",
    sharePlace: "Partager ce lieu",
    share: "Partager",
    // The title handed to the system share sheet with the link of a place.
    shareTitle: "DiverCity",
  },
  placement: {
    label: "Pose d'une épingle",
    prompt: "Faites glisser la carte pour amener la pointe au bon endroit.",
    confirm: "Valider ici",
    cancel: "Annuler",
  },
  measure: {
    start: "Mesurer",
    label: "Mesure",
    from: "Touchez le point de départ.",
    to: "Touchez le point d'arrivée.",
    again: "Touchez la carte pour recommencer.",
    finish: "Effacer la mesure",
    flat: (distance: string) => `${distance} à plat`,
    bearing: (out: string, back: string) => `Cap magnétique ${out}, retour ${back}`,
    tooClose: "Points trop proches pour un cap.",
    alongBottom: (distance: string) => `${distance} le long du fond`,
    alongBottomReading: "Lecture des profondeurs…",
    alongBottomUnknown:
      "Longueur le long du fond inconnue\u00a0: une partie du trajet est hors des données.",
    depths: (from: string, to: string) => `De ${from} à ${to} de profondeur`,
    noDepth: "—",
  },
  editor: {
    newTitle: "Nouvelle épingle",
    editTitle: "Modifier l'épingle",
    position: "Position (LV95)",
    move: "Déplacer",
    cancel: "Annuler",
    draftMarker: "Nouvelle épingle",
    name: "Nom",
    type: "Type",
    chooseType: "Choisir un type",
    depth: "Profondeur (m)",
    depthFormat: "De 0,1 à 999,9, au dixième.",
    depthSource: "Source de la profondeur",
    model: "Lue sur la carte",
    measured: "Mesurée en plongée",
    note: "Note",
    save: "Enregistrer",
    refused:
      "Vérifiez le nom (1 à 80 caractères, sans caractère invisible) et la note (2 000 caractères au plus).",
    limited: "Trop de modifications en peu de temps. Réessayez dans quelques minutes.",
    signedOut: "Votre session a expiré. Reconnectez-vous, puis enregistrez à nouveau.",
    failed: "Enregistrement impossible. Réessayez dans un moment.",
    changed: (fields: string) =>
      `Quelqu'un a modifié cette épingle pendant que vous l'éditiez${fields ? ` (${fields})` : ""}. Votre saisie est gardée\u00a0: «\u00a0Enregistrer\u00a0» remplacera sa version, «\u00a0Annuler\u00a0» affichera la sienne.`,
    deletedMeanwhile:
      "Cette épingle a été supprimée entre-temps\u00a0: votre saisie ne peut plus être enregistrée.",
    fieldNames: {
      name: "nom",
      type: "type",
      position: "position",
      depth: "profondeur",
      note: "note",
    },
  },
  filters: {
    legend: "Types",
    type: "Type",
    all: "Tous",
    none: "Aucun",
    some: (count: number) => `${count} types`,
  },
  export: {
    csv: "Exporter en CSV",
    geoJson: "Exporter en GeoJSON",
    modelSource: "Lue sur la carte (swissBATHY3D, swisstopo)",
    measuredSource: "Mesurée en plongée",
    attribution:
      "Profondeurs «\u00a0model\u00a0»\u00a0: Source\u00a0: Office fédéral de topographie swisstopo (swissBATHY3D)",
  },
  depthSources: {
    model: "lue sur la carte",
    measured: "mesurée en plongée",
  },
  pinTypes: {
    wreck: "Épave",
    structure: "Structure",
    relief: "Relief",
    fauna_flora: "Faune et flore",
    landmark: "Repère",
    hazard: "Danger",
    other: "Autre",
  },
  // MapLibre's own texts, passed to the map as its locale.
  mapLibre: {
    "Map.Title": "Carte",
    "NavigationControl.ZoomIn": "Zoom avant",
    "NavigationControl.ZoomOut": "Zoom arrière",
    "NavigationControl.ResetBearing": "Glisser pour tourner la carte, cliquer pour revenir au nord",
    "GeolocateControl.FindMyLocation": "Afficher ma position",
  },
  locate: {
    unavailable:
      "Position indisponible. Autorisez la localisation pour ce site dans les réglages du navigateur.",
    dismiss: "OK",
  },
} as const;
