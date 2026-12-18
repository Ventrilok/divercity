/** A page of the site that prose links to. */
export type ProsePage = "contact" | "privacy" | "terms";

/**
 * A piece of prose: plain text, text in bold, a link to a page of the site, to its source code or elsewhere,
 * or the contact address.
 */
export type Prose = readonly (
  | string
  | { strong: string }
  | { link: string; to: ProsePage | "code" }
  | { link: string; url: string }
  | { contactAddress: true }
)[];

/** A section of the page; `warning` draws its text in the caution box. */
export type Section = { title: string; body: readonly Prose[]; warning?: boolean };

const data: Section = {
  title: "D’où viennent les données",
  body: [
    [
      "Les isobathes viennent du modèle ",
      { strong: "swissBATHY3D" },
      " de l’Office fédéral de topographie swisstopo, tout comme les fonds de carte et les photos aériennes. Les profondeurs sont calculées par rapport à un niveau du lac fixe, lui aussi fourni par swisstopo.",
    ],
    [
      "Les épingles sont ajoutées par la communauté. Une profondeur peut être ",
      { strong: "mesurée en plongée" },
      " ou ",
      { strong: "lue sur la carte" },
      " (précédée de ≈)\u00a0: la fiche indique toujours laquelle.",
    ],
  ],
};

const care: Section = {
  title: "Prudence",
  body: [
    [
      "DiverCity est une aide à la préparation, pas un outil de navigation. Les positions et les profondeurs peuvent être fausses ou datées. Plongez dans les limites de votre formation et vérifiez les conditions sur place.",
    ],
  ],
  warning: true,
};

const team: Section = {
  title: "Qui est derrière",
  body: [
    [
      "Le site est hébergé en Suisse chez Infomaniak. Son code est public sur ",
      { link: "GitHub", to: "code" },
      ".",
    ],
  ],
};

const sites: Section = {
  title: "Les sites",
  body: [
    [
      "Le premier site est ",
      { strong: "Boudry plage" },
      ", sur le lac de Neuchâtel. La carte couvre aujourd’hui 22 lacs suisses. Vous aimeriez voir votre site\u00a0? ",
      { link: "Proposez-le", to: "contact" },
      ".",
    ],
  ],
};

const rules: Section = {
  title: "Règles et confidentialité",
  body: [
    [
      "Ce que DiverCity fait de vos données est expliqué dans la ",
      { link: "politique de confidentialité", to: "privacy" },
      ", les règles de la carte dans les ",
      { link: "conditions d’utilisation", to: "terms" },
      ".",
    ],
  ],
};

export const frAbout = {
  about: {
    title: "Une carte de plongée tenue par les plongeurs",
    lead: "Épaves, tombants, herbiers, dangers\u00a0: DiverCity rassemble sur une carte bathymétrique ce que chacun a vu sous l’eau.",
    how: {
      title: "Comment ça marche",
      steps: {
        explore: {
          title: "Explorer",
          text: "Choisissez un site, filtrez par type, mesurez une distance et un cap entre deux points avant de vous mettre à l’eau.",
        },
        add: {
          title: "Ajouter",
          text: "De retour sur le bord, placez une épingle sur ce que vous avez trouvé, avec la profondeur lue sur votre ordinateur.",
        },
        fix: {
          title: "Corriger",
          text: "Comme sur un wiki, chacun peut améliorer une épingle. Chaque changement porte le nom de son auteur.",
        },
      },
    },
    sections: [data, care, team, sites, rules],
    /** Before the number of the version the site was built from. */
    version: "Version",
  },
};
