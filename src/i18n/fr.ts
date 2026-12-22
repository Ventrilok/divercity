// French punctuation: U+00A0 (written \u00a0) keeps ":", "?", "«" and "»" on the line of their word.
import { frAbout } from "./fr-about";
import { frAuth } from "./fr-auth";
import { frContact } from "./fr-contact";
import { frLegal } from "./fr-legal";
import { frPinsPage } from "./fr-pins-page";
import { frPosition } from "./fr-position";
import { frScreens } from "./fr-screens";
import { frShell } from "./fr-shell";
import { frSites } from "./fr-sites";

export const fr = {
  attribution: "Source\u00a0: Office fédéral de topographie swisstopo",
  readout: {
    label: "Lecture de la profondeur",
    depth: "Profondeur",
    noDepth: "—",
    hint: "Survolez ou touchez la carte pour lire la profondeur.",
  },
  appName: "DiverCity",
  map: {
    title: "Carte des lacs",
    // A round marker holding the pins that would overlap on screen.
    group: (count: number) => `${count} épingles, agrandir`,
  },
  // « + Ajouter » in the map's tools, and the choices of its menu.
  add: { button: "Ajouter", pin: "Une épingle", site: "Un site" },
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
  ...frLegal,
  ...frPinsPage,
  ...frPosition,
  ...frScreens,
  ...frShell,
  ...frSites,
  pins: {
    title: "Épingles",
    close: "Fermer",
    openSheet: "Voir la fiche",
    move: "Déplacer",
    depthLabel: "Profondeur",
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
    modified: (day: string, author: string | null) =>
      author ? `Modifiée le ${day} par ${author}` : `Modifiée le ${day}`,
  },
  links: { missing: "Cette épingle n'existe pas ou a été supprimée." },
  // Under a sheet's icons on a touch screen, with « measure.start »: short, as five stand side by side.
  sheetWords: { edit: "Modifier", move: "Déplacer", link: "Lien", remove: "Supprimer" },
  share: {
    button: "Copier le lien",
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
    siteGone:
      "Le site de cette épingle a été supprimé\u00a0: elle ne peut pas être remise en ligne.",
    // Its site's entry moved more than 1 km away while the pin was deleted.
    tooFar:
      "Le point d'entrée de son site est maintenant à plus de 1\u00a0km de cette épingle\u00a0: elle ne peut pas être remise en ligne.",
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
  },
  editor: {
    newTitle: "Nouvelle épingle",
    editTitle: "Modifier l'épingle",
    move: "Déplacer",
    moveCancel: "Annuler le déplacement",
    // While the point follows the map, under the pin fixed at its centre.
    follow: "Faites glisser la carte pour amener la pointe au bon endroit.",
    cancel: "Annuler",
    name: "Nom",
    type: "Type",
    chooseType: "Choisir un type",
    typeMissing: "Choisissez un type.",
    depth: "Profondeur (m)",
    depthFormat: "De 0,1 à 999,9, au dixième.",
    depthSource: "Source de la profondeur",
    model: "Lue sur la carte",
    measured: "Mesurée en plongée",
    note: "Note",
    site: "Site",
    chooseSite: "Choisir un site",
    noSite:
      "Aucun site à moins de 1\u00a0km. Fermez le formulaire, puis «\u00a0+ Ajouter\u00a0» › «\u00a0Un site\u00a0».",
    // The pin's site lies more than 1 km away, as after the pin moved: the database would refuse it.
    siteTooFar:
      "Ce site est à plus de 1\u00a0km de l'épingle\u00a0: déplacez l'épingle ou choisissez un site plus proche.",
    // The pin's site while the list of sites does not hold it (not read yet, or created by someone since).
    currentSite: "Site actuel",
    save: "Enregistrer",
    refused:
      "Vérifiez le nom (1 à 80 caractères, sans caractère invisible), la note (2 000 caractères au plus) et que l'épingle est à moins de 1\u00a0km de son site.",
    limited: "Trop de modifications en peu de temps. Réessayez dans quelques minutes.",
    signedOut: "Votre session a expiré. Reconnectez-vous, puis enregistrez à nouveau.",
    failed: "Enregistrement impossible. Réessayez dans un moment.",
    siteGone: "Ce site a été supprimé entre-temps. Choisissez-en un autre.",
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
    checkAll: "Tout cocher",
    uncheckAll: "Tout décocher",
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
    model: "estimée",
    measured: "mesurée en plongée",
  },
  depthSourceWords: { model: "Estimée", measured: "Mesurée" },
  pinTypes: {
    wreck: "Épave",
    structure: "Structure",
    statue: "Statue",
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
    notFound: "Position introuvable, réessayez à l'extérieur.",
    dismiss: "OK",
  },
} as const;
