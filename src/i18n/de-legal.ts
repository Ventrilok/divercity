import type { Section } from "./fr-about";
import type { frLegal } from "./fr-legal";

const PRIVACY_UPDATED = "Aktualisiert am 28.\u00a0Dezember 2026.";
const TERMS_UPDATED = "Aktualisiert am 11.\u00a0Dezember 2026.";
const CC_BY_SA = "https://creativecommons.org/licenses/by-sa/4.0/deed.de";
const EDOEB = "https://www.edoeb.admin.ch/de";

const privacy: readonly Section[] = [
  {
    title: "Wer verantwortlich ist",
    body: [
      [
        "DiverCity wird privat von Pierre-Benoît Querton in der Schweiz betrieben. Für alle Fragen zu Ihren Daten schreiben Sie an ",
        { contactAddress: true },
        ".",
      ],
    ],
  },
  {
    title: "Ohne Konto",
    body: [
      [
        "Sie sehen sich die Karte und die Pins an, ohne etwas preiszugeben. DiverCity verwendet weder Reichweitenmessung noch Werbung noch Tracking-Cookies.",
      ],
      [
        "Wie bei jeder Website sehen die Server, welche die Seiten und die Karten ausliefern, die IP-Adresse Ihres Geräts und halten sie in ihren technischen Protokollen fest: siehe «Dienstleister».",
      ],
    ],
  },
  {
    title: "Mit Konto",
    body: [
      [
        { strong: "E-Mail-Adresse" },
        ": Sie dient dazu, Ihr Konto zu bestätigen und Ihnen einen Link zu senden, wenn Sie Ihr Passwort vergessen. Sie wird nie auf der Website angezeigt.",
      ],
      [
        { strong: "Passwort" },
        ": Es wird nur in einer unkenntlich gemachten Form gespeichert, aus der es sich nicht zurücklesen lässt.",
      ],
      [
        { strong: "Pseudonym" },
        ": Es ist öffentlich und zeichnet die Pins, die Sie erstellen oder ändern.",
      ],
      [
        { strong: "Pins" },
        ": Jede Version wird mit ihrem Autor und ihrem Datum aufbewahrt. Aktive Pins sind für alle sichtbar, ihr Verlauf und die gelöschten Pins für registrierte Taucher.",
      ],
      [
        { strong: "Gesehene Pins" },
        ": Wenn Sie «Gesehen» antippen, speichert DiverCity den Pin, Ihr Konto und das Datum; öffentlich sind nur die Anzahl der Taucher und das letzte Datum, und der Eintrag bleibt unter Ihrem Namen «divers-» bestehen, wenn Sie Ihr Konto löschen.",
      ],
    ],
  },
  {
    title: "Ihr Standort",
    body: [
      [
        "Die Standort-Schaltfläche fragt Ihren Browser nach Ihrem Standort, nur wenn Sie sie antippen, um die Karte auf Sie zu zentrieren. Er wird weder übermittelt noch gespeichert und erscheint nie in der Adresse der Seite. Nur die Kartenmitte wird in die Adresse geschrieben, wenn Sie die Karte selbst verschieben, damit diese Adresse geteilt werden kann.",
      ],
    ],
  },
  {
    title: "In Ihrem Browser",
    body: [
      [
        "Ihre Anmeldung, das helle oder dunkle Design und der Zustand des Menüs werden in Ihrem Browser gespeichert, nicht bei uns. Sie verschwinden, wenn Sie die Daten der Website löschen.",
      ],
    ],
  },
  {
    title: "Dienstleister",
    body: [
      [
        { strong: "Supabase" },
        ": Datenbank und Konten, gespeichert in Zürich, Schweiz, von einem US-amerikanischen Unternehmen.",
      ],
      [{ strong: "Infomaniak" }, ": Hosting der Website und Versand der E-Mails, in der Schweiz."],
      [
        { strong: "Cloudflare Turnstile" },
        ": Prüfung gegen Bots, nur bei den Kontoformularen. Dieses US-amerikanische Unternehmen sieht Ihre IP-Adresse und technische Informationen über Ihren Browser.",
      ],
      [
        { strong: "swisstopo" },
        ": Die Hintergrundkarten kommen direkt von den Servern des Bundes, die Ihre IP-Adresse sehen.",
      ],
      [
        { strong: "Google Maps" },
        ": öffnet sich ausserhalb von DiverCity, nur wenn Sie bei einem Tauchplatz auf «Route» oder auf einen Ort in der Nähe (Parkplatz, Defibrillator…) tippen. DiverCity übermittelt nur die Koordinaten des Tauchplatzes oder des Ortes. Dieses US-amerikanische Unternehmen sieht dann Ihre IP-Adresse und wendet seine eigenen Regeln an.",
      ],
    ],
  },
  {
    title: "Wie lange",
    body: [
      [
        "Ihre Kontodaten werden aufbewahrt, solange Ihr Konto besteht. Wenn Sie es auf der Seite Profil löschen, werden Ihre E-Mail-Adresse, Ihr Passwort und Ihre Sitzungen gelöscht, und Ihr Pseudonym wird zu «divers-» mit einer Nummer. Ihre Pins und deren Verlauf bleiben unter diesem Namen auf der Karte: Sie sind Inhalte der Community.",
      ],
      [
        "Die technischen Protokolle werden von den Dienstleistern für die von ihnen festgelegte Dauer aufbewahrt.",
      ],
    ],
  },
  {
    title: "Ihre Rechte",
    body: [
      [
        "Das Schweizer Datenschutzgesetz (DSG) und, wenn Sie in der Europäischen Union leben, die europäische Datenschutz-Grundverordnung (DSGVO) geben Ihnen das Recht zu erfahren, welche Daten wir über Sie haben, und diese berichtigen oder löschen zu lassen. Schreiben Sie an ",
        { contactAddress: true },
        ". Ihr Pseudonym ändern und Ihr Konto löschen Sie selbst auf der Seite Profil.",
      ],
      [
        "Sie können sich auch an den ",
        { link: "Eidgenössischen Datenschutz- und Öffentlichkeitsbeauftragten (EDÖB)", url: EDOEB },
        " oder an die Behörde Ihres Landes wenden.",
      ],
    ],
  },
];

const terms: readonly Section[] = [
  {
    title: "Eine Karte, gepflegt wie ein Wiki",
    body: [
      [
        "Alle registrierten Taucher können jeden beliebigen Pin erstellen, ändern, verschieben oder löschen. Jede Änderung wird mit ihrem Autor und ihrem Datum aufbewahrt, und ein gelöschter Pin kann wiederhergestellt werden.",
      ],
      [
        "Der Administrator kann eine frühere Version eines Pins wiederherstellen und ein Konto sperren, das der Karte schadet.",
      ],
    ],
  },
  {
    title: "Was Sie veröffentlichen",
    body: [
      [
        "Veröffentlichen Sie, was Sie selbst gesehen oder gemessen haben oder was Sie teilen dürfen. Nichts Rechtswidriges oder Beleidigendes und keine Informationen über andere Personen.",
      ],
      [
        "Die Pins werden unter der Lizenz ",
        { link: "Creative Commons BY-SA 4.0", url: CC_BY_SA },
        " veröffentlicht: Alle dürfen sie weiterverwenden, auch ausserhalb von DiverCity, sofern sie DiverCity und seine Mitwirkenden nennen und ihre Ergänzungen unter derselben Lizenz weitergeben. Mit dem Veröffentlichen stimmen Sie zu, dass Ihr Beitrag so verbreitet wird, gezeichnet mit Ihrem Pseudonym.",
      ],
    ],
  },
  {
    title: "Vorsicht",
    body: [
      [
        "Positionen und Tiefen sind Richtwerte. Sie stammen aus einem Modell oder von Tauchern wie Ihnen und können falsch oder veraltet sein. Sie ersetzen weder die Vorbereitung Ihres Tauchgangs noch die Kenntnis des Tauchplatzes noch Ihre Ausbildung.",
      ],
      [
        "Sie tauchen auf eigene Verantwortung. Soweit gesetzlich zulässig, haftet DiverCity nicht für die Folgen eines Tauchgangs, der mit der Karte vorbereitet wurde.",
      ],
    ],
    warning: true,
  },
  {
    title: "Kartendaten",
    body: [
      [
        "Hintergrundkarten, Luftbilder und Tiefenlinien: Quelle: Bundesamt für Landestopografie swisstopo (swissBATHY3D, SWISSIMAGE, Landeskarte).",
      ],
    ],
  },
  {
    title: "Der Dienst",
    body: [
      [
        "DiverCity ist ein ehrenamtliches Projekt, ohne Gewähr für die Verfügbarkeit. Diese Regeln können sich ändern; das Datum ihrer letzten Aktualisierung steht oben auf der Seite. Sie unterstehen schweizerischem Recht.",
      ],
      ["Eine Frage? ", { link: "Schreiben Sie uns", to: "contact" }, "."],
    ],
  },
];

export const deLegal: typeof frLegal = {
  privacy: {
    intro: `Was DiverCity über Sie weiss, warum, und was Sie damit tun können. ${PRIVACY_UPDATED}`,
    sections: privacy,
  },
  terms: {
    intro: `Die Regeln von DiverCity, in einfachen Worten. Mit dem Erstellen eines Kontos akzeptieren Sie sie. ${TERMS_UPDATED}`,
    sections: terms,
  },
};

// The line at the top of a German legal page: the owner decided the French version prevails.
export const deFrenchPrevails = {
  text: "Dies ist eine Übersetzung. Bei Abweichungen ist die französische Fassung massgebend.",
  link: "Zur französischen Fassung",
};
