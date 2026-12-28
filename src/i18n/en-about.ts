import type { frAbout, Section } from "./fr-about";

const data: Section = {
  title: "Where the data comes from",
  body: [
    [
      "The depth contours come from the ",
      { strong: "swissBATHY3D" },
      " model of the Federal Office of Topography swisstopo, as do the base maps and the aerial photos. Depths are calculated from a fixed lake level, also provided by swisstopo.",
    ],
    [
      "Pins are added by the community. Their depth is the map’s at that spot: the lake bottom, not the top of a wreck. If it is not right, move the pin. Where the map has no depth, it is the one given by a diver.",
    ],
  ],
};

const care: Section = {
  title: "Caution",
  body: [
    [
      "DiverCity helps you prepare a dive; it is not a navigation tool. Positions and depths may be wrong or out of date. Dive within the limits of your training and check the conditions on site.",
    ],
  ],
  warning: true,
};

const team: Section = {
  title: "Who is behind it",
  body: [
    [
      "The site is hosted in Switzerland by Infomaniak. Its code is public on ",
      { link: "GitHub", to: "code" },
      ".",
    ],
  ],
};

const sites: Section = {
  title: "The sites",
  body: [
    [
      "The first site is ",
      { strong: "Boudry plage" },
      ", on Lake Neuchâtel. The map now covers 22 Swiss lakes. Would you like to see your site here? ",
      { link: "Suggest it", to: "contact" },
      ".",
    ],
  ],
};

const rules: Section = {
  title: "Rules and privacy",
  body: [
    [
      "What DiverCity does with your data is explained in the ",
      { link: "privacy policy", to: "privacy" },
      ", and the rules of the map in the ",
      { link: "terms of use", to: "terms" },
      ".",
    ],
  ],
};

export const enAbout: typeof frAbout = {
  about: {
    title: "A dive map kept by divers",
    lead: "Wrecks, drop-offs, weed beds, hazards: DiverCity gathers on a bathymetric map what everyone has seen underwater.",
    how: {
      title: "How it works",
      steps: {
        explore: {
          title: "Explore",
          text: "Choose a site, filter by type, measure a distance and a bearing between two points before you get in the water.",
        },
        add: {
          title: "Add",
          text: "Back on shore, place a pin on what you found: the map gives the depth. Where it has none, you can give it yourself.",
        },
        fix: {
          title: "Correct",
          text: "As on a wiki, anyone can improve a pin. Every change carries the name of its author.",
        },
      },
    },
    sections: [data, care, team, sites, rules],
    /** Before the number of the version the site was built from. */
    version: "Version",
  },
};
