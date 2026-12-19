import type { frScreens } from "./fr-screens";

export const deScreens: typeof frScreens = {
  nav: { label: "Hauptnavigation" },
  pageTitle: (screen: string) => `${screen} · DiverCity`,
  screens: {
    titles: {
      pins: "Pins",
      signIn: "Anmeldung",
      signUp: "Registrierung",
      forgotPassword: "Passwort vergessen",
      profile: "Profil",
      contact: "Kontakt",
      about: "So funktioniert es",
      privacy: "Datenschutz",
      terms: "Nutzungsbedingungen",
    },
    notFound: {
      title: "Seite nicht gefunden",
      text: "Unter dieser Adresse gibt es keine Seite von DiverCity.",
    },
    backToMap: "Zurück zur Karte",
  },
};
