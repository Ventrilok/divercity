import type { Section } from "./fr-about";
import type { frLegal } from "./fr-legal";

const PRIVACY_UPDATED = "Updated on 28 December 2026.";
const TERMS_UPDATED = "Updated on 11 December 2026.";
const CC_BY_SA = "https://creativecommons.org/licenses/by-sa/4.0/deed.en";
const FDPIC = "https://www.edoeb.admin.ch/en";

const privacy: readonly Section[] = [
  {
    title: "Who is responsible",
    body: [
      [
        "DiverCity is run privately by Pierre-Benoît Querton, in Switzerland. For any question about your data, write to ",
        { contactAddress: true },
        ".",
      ],
    ],
  },
  {
    title: "Without an account",
    body: [
      [
        "You view the map and the pins without giving anything. DiverCity uses no audience measurement, no advertising and no tracking cookies.",
      ],
      [
        "As with any website, the servers that deliver the pages and the maps see the IP address of your device and record it in their technical logs: see “Providers”.",
      ],
    ],
  },
  {
    title: "With an account",
    body: [
      [
        { strong: "Email address" },
        ": it is used to confirm your account and to send you a link if you forget your password. It is never shown on the site.",
      ],
      [
        { strong: "Password" },
        ": it is only kept in a scrambled form, from which it cannot be read back.",
      ],
      [{ strong: "Display name" }, ": it is public and signs the pins you create or edit."],
      [
        { strong: "Pins" },
        ": every version is kept with its author and its date. Pins online are visible to everyone; their history and deleted pins are visible to registered divers.",
      ],
      [
        { strong: "Pins seen" },
        ": when you press “I've seen it”, DiverCity keeps the pin, your account and the date; only the number of divers and the latest date are public, and the record stays under your “divers-” name if you delete your account.",
      ],
    ],
  },
  {
    title: "Your location",
    body: [
      [
        "The location button asks your browser for your location, only when you tap it, to centre the map on you. It is neither sent nor stored, and it never goes into the page address. Only the centre of the map, when you move the map yourself, is written into the address, so that it can be shared.",
      ],
    ],
  },
  {
    title: "In your browser",
    body: [
      [
        "Your sign-in, the light or dark theme and the state of the menu are kept in your browser, not by us. They disappear when you clear the site’s data.",
      ],
    ],
  },
  {
    title: "Providers",
    body: [
      [
        { strong: "Supabase" },
        ": database and accounts, stored in Zurich, Switzerland, by an American company.",
      ],
      [{ strong: "Infomaniak" }, ": hosting of the site and sending of emails, in Switzerland."],
      [
        { strong: "Cloudflare Turnstile" },
        ": robot check, on the account forms only. This American company sees your IP address and technical information about your browser.",
      ],
      [
        { strong: "swisstopo" },
        ": the base maps come directly from the servers of the Swiss Confederation, which see your IP address.",
      ],
      [
        { strong: "Google Maps" },
        ": opens outside DiverCity, only when you press “Directions” or a nearby place (car park, defibrillator…) on a dive site. DiverCity passes it nothing but the coordinates of the site or the place. This American company then sees your IP address and applies its own rules.",
      ],
    ],
  },
  {
    title: "How long",
    body: [
      [
        "Your account data is kept for as long as your account exists. When you delete your account from the Profile page, your email address, your password and your sessions are erased, and your display name becomes “divers-” followed by a number. Your pins and their history stay on the map under that name: they are community content.",
      ],
      ["The technical logs are kept by the providers, for the period they set."],
    ],
  },
  {
    title: "Your rights",
    body: [
      [
        "The Swiss data protection law, and the European regulation (GDPR) if you live in the European Union, entitle you to know what data we hold about you, and to have it corrected or erased. Write to ",
        { contactAddress: true },
        ". You change your display name and delete your account yourself, from the Profile page.",
      ],
      [
        "You can also contact the ",
        { link: "Federal Data Protection and Information Commissioner", url: FDPIC },
        ", or the authority of your country.",
      ],
    ],
  },
];

const terms: readonly Section[] = [
  {
    title: "A map kept like a wiki",
    body: [
      [
        "Any registered diver can create, edit, move or delete any pin. Every change is kept with its author and its date, and a deleted pin can be put back online.",
      ],
      [
        "The administrator can restore an earlier version of a pin and block an account that damages the map.",
      ],
    ],
  },
  {
    title: "What you publish",
    body: [
      [
        "Publish what you have seen or measured yourself, or what you have the right to share. Nothing illegal or abusive, and no information about other people.",
      ],
      [
        "Pins are published under the ",
        { link: "Creative Commons BY-SA 4.0", url: CC_BY_SA },
        " licence: anyone may reuse them, even outside DiverCity, by crediting DiverCity and its contributors and by sharing their additions under the same licence. By publishing, you accept that your contribution is distributed in this way, signed with your display name.",
      ],
    ],
  },
  {
    title: "Caution",
    body: [
      [
        "Positions and depths are for guidance only. They come from a model or from divers like you, and may be wrong or out of date. They replace neither the planning of your dive, nor knowledge of the site, nor your training.",
      ],
      [
        "You dive on your own responsibility. To the extent permitted by law, DiverCity is not liable for the consequences of a dive prepared with the map.",
      ],
    ],
    warning: true,
  },
  {
    title: "Map data",
    body: [
      [
        "Base maps, aerial photos and depth contours: Source: Federal Office of Topography swisstopo (swissBATHY3D, SWISSIMAGE, national map).",
      ],
    ],
  },
  {
    title: "The service",
    body: [
      [
        "DiverCity is a volunteer project, with no guarantee of availability. These rules may change; the date of their last update is shown at the top of the page. They are governed by Swiss law.",
      ],
      ["A question? ", { link: "Write to us", to: "contact" }, "."],
    ],
  },
];

export const enLegal: typeof frLegal = {
  privacy: {
    intro: `What DiverCity knows about you, why, and what you can do about it. ${PRIVACY_UPDATED}`,
    sections: privacy,
  },
  terms: {
    intro: `The rules of DiverCity, in plain words. By creating an account, you accept them. ${TERMS_UPDATED}`,
    sections: terms,
  },
};

// Kept beside enLegal so the legal pages keep the French shape; shown at the top of each English legal page.
export const enFrenchPrevails = {
  text: "This page is a translation. If it differs from the French version, the French version prevails.",
  link: "Read the French version",
};
