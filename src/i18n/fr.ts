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
  auth: {
    signIn: "Se connecter",
    title: "Connexion",
    intro: "Recevez un lien de connexion par e-mail, sans mot de passe.",
    email: "Adresse e-mail",
    send: "Recevoir le lien",
    sending: "Envoi…",
    sent: (email: string) =>
      `Lien envoyé à ${email}. Ouvrez-le sur cet appareil pour vous connecter.`,
    failed: "Envoi impossible. Réessayez dans un moment.",
    captcha: "Vérification anti-robot",
    close: "Fermer",
    linkExpired: "Ce lien de connexion a expiré ou a déjà servi. Demandez-en un nouveau.",
  },
  account: {
    title: "Mon compte",
    signedInWith: "Connecté avec",
    displayName: "Pseudonyme",
    hint: "Visible par tous, 2 à 30 caractères.",
    save: "Enregistrer",
    saved: "Pseudonyme enregistré.",
    taken: "Ce pseudonyme est déjà pris.",
    invalid:
      "Entre 2 et 30 caractères, sans espace au début ni à la fin. Certains emoji ne sont pas acceptés.",
    failed: "Enregistrement impossible. Réessayez dans un moment.",
    signOut: "Se déconnecter",
    close: "Fermer",
  },
  pins: {
    title: "Épingles",
    toggle: (count: number) => `Épingles (${count})`,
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
  },
} as const;
