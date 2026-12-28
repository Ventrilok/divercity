import type { frAbout, Section } from "./fr-about";

const data: Section = {
  title: "Woher die Daten stammen",
  body: [
    [
      "Die Tiefenlinien stammen aus dem Modell ",
      { strong: "swissBATHY3D" },
      " des Bundesamts für Landestopografie swisstopo, ebenso wie die Hintergrundkarten und die Luftbilder. Die Tiefen beziehen sich auf einen festen Seespiegel, der ebenfalls von swisstopo stammt.",
    ],
    [
      "Die Pins werden von der Community hinzugefügt. Ihre Tiefe ist die der Karte an dieser Stelle: der Seegrund, nicht der höchste Punkt eines Wracks. Stimmt sie nicht, verschieben Sie den Pin. Wo die Karte keine Tiefe hat, ist es die von einem Taucher angegebene.",
    ],
  ],
};

const care: Section = {
  title: "Vorsicht",
  body: [
    [
      "DiverCity ist eine Hilfe bei der Vorbereitung, kein Navigationsinstrument. Positionen und Tiefen können falsch oder veraltet sein. Tauchen Sie innerhalb der Grenzen Ihrer Ausbildung und prüfen Sie die Bedingungen vor Ort.",
    ],
  ],
  warning: true,
};

const team: Section = {
  title: "Wer dahintersteht",
  body: [
    [
      "Die Website wird in der Schweiz bei Infomaniak gehostet. Ihr Code ist öffentlich auf ",
      { link: "GitHub", to: "code" },
      ".",
    ],
  ],
};

const sites: Section = {
  title: "Die Tauchplätze",
  body: [
    [
      "Der erste Tauchplatz ist ",
      { strong: "Boudry plage" },
      " am Neuenburgersee. Die Karte umfasst heute 22 Schweizer Seen. Möchten Sie Ihren Tauchplatz hier sehen? ",
      { link: "Schlagen Sie ihn vor", to: "contact" },
      ".",
    ],
  ],
};

const rules: Section = {
  title: "Regeln und Datenschutz",
  body: [
    [
      "Was DiverCity mit Ihren Daten macht, steht in der ",
      { link: "Datenschutzerklärung", to: "privacy" },
      ", die Regeln der Karte in den ",
      { link: "Nutzungsbedingungen", to: "terms" },
      ".",
    ],
  ],
};

export const deAbout: typeof frAbout = {
  about: {
    title: "Eine Tauchkarte, gepflegt von Tauchern",
    lead: "Wracks, Steilwände, Unterwasserwiesen, Gefahren: DiverCity sammelt auf einer bathymetrischen Karte, was jede und jeder unter Wasser gesehen hat.",
    how: {
      title: "So funktioniert es",
      steps: {
        explore: {
          title: "Erkunden",
          text: "Wählen Sie einen Tauchplatz, filtern Sie nach Typ, messen Sie Distanz und Kurs zwischen zwei Punkten, bevor Sie ins Wasser gehen.",
        },
        add: {
          title: "Hinzufügen",
          text: "Zurück am Ufer setzen Sie einen Pin auf das, was Sie gefunden haben: Die Karte gibt die Tiefe an. Wo sie keine hat, können Sie sie selbst angeben.",
        },
        fix: {
          title: "Korrigieren",
          text: "Wie bei einem Wiki kann jede und jeder einen Pin verbessern. Jede Änderung trägt den Namen ihres Autors.",
        },
      },
    },
    sections: [data, care, team, sites, rules],
    /** Before the number of the version the site was built from. */
    version: "Version",
  },
};
