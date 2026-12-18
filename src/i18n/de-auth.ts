import type { frAuth } from "./fr-auth";
import type { Texts } from "./texts";

// Sign-in, sign-up and account texts. Same punctuation rule as de.ts.
export const deAuth: Texts<typeof frAuth> = {
  authPage: {
    pictureTitle: "Machen Sie dort weiter, wo Sie aufgehört haben",
    pictureText: (site: string, count: number | null) =>
      `${site}${count === null ? "" : ` · ${count} Pin${count === 1 ? "" : "s"}`} · Tiefen beim Tauchen gemessen oder von der swisstopo-Karte abgelesen`,
  },
  auth: {
    signIn: "Anmelden",
    title: "Anmeldung",
    email: "E-Mail-Adresse",
    password: "Passwort",
    submit: "Anmelden",
    submitting: "Anmeldung…",
    wrongCredentials: "E-Mail-Adresse oder Passwort falsch.",
    notConfirmed:
      "Diese Adresse ist noch nicht bestätigt: Fordern Sie per E-Mail einen Code an, um sie zu aktivieren.",
    resend: "Code anfordern",
    failed: "Anmeldung nicht möglich. Versuchen Sie es später erneut.",
    captcha: "Sicherheitsprüfung",
    captchaFailed:
      "Die Sicherheitsprüfung konnte nicht geladen werden. Versuchen Sie es später erneut.",
    limited: "Zu viele Versuche. Versuchen Sie es in einigen Minuten erneut.",
    forgot: "Passwort vergessen?",
    noAccount: "Noch kein Konto?",
    createAccount: "Konto erstellen",
    linkExpired:
      "Dieser Link ist abgelaufen oder wurde bereits verwendet. Melden Sie sich an, um einen neuen zu erhalten, oder nutzen Sie «Passwort vergessen».",
  },
  signUp: {
    title: "Konto erstellen",
    displayName: "Pseudonym",
    displayNameHint: "Für alle auf den Pins sichtbar, 2 bis 30 Zeichen.",
    email: "E-Mail-Adresse",
    emailHint: "Wird nie auf der Website angezeigt.",
    password: "Passwort",
    passwordHint: "Mindestens 8 Zeichen.",
    passwordAgain: "Passwort bestätigen",
    passwordMismatch: "Die beiden Passwörter stimmen nicht überein.",
    passwordsMatch: "Die beiden Passwörter stimmen überein.",
    exists: "Für diese Adresse besteht bereits ein Konto.",
    submit: "Konto erstellen",
    submitting: "Wird erstellt…",
    nameRefused: "Dieses Pseudonym konnte nicht gespeichert werden. Wählen Sie ein anderes.",
    weakPassword: "Passwort zu kurz: mindestens 8 Zeichen.",
    failed: "Erstellen nicht möglich. Versuchen Sie es später erneut.",
    legal: {
      start: "Mit dem Erstellen eines Kontos akzeptieren Sie die ",
      terms: "Nutzungsbedingungen",
      and: " und die ",
      privacy: "Datenschutzerklärung",
    },
    haveAccount: "Schon ein Konto?",
    signIn: "Anmelden",
    changeEmail: "Adresse ändern",
  },
  code: {
    title: "Prüfen Sie Ihre E-Mails",
    sent: (email: string) =>
      `Soeben wurde ein Code an ${email} gesendet. Geben Sie ihn unten ein: Er läuft nach einer Stunde ab.`,
    label: "Code aus der E-Mail",
    submit: "Bestätigen",
    checking: "Wird geprüft…",
    wrong:
      "Dieser Code ist falsch oder abgelaufen. Prüfen Sie ihn oder fordern Sie einen neuen an.",
    resend: "Code erneut senden",
    resent: (email: string) => `Neuer Code an ${email} gesendet.`,
    failed: "Prüfung nicht möglich. Versuchen Sie es später erneut.",
  },
  welcome: {
    title: (name: string | null) => `Willkommen bei DiverCity${name ? `, ${name}` : ""}!`,
    text: "Ihr Konto ist aktiv. Sie können jetzt Pins auf der Karte hinzufügen und bearbeiten.",
    explore: "Karte erkunden",
  },
  forgot: {
    title: "Passwort vergessen",
    intro: "Erhalten Sie per E-Mail einen Link, um ein neues Passwort zu wählen.",
    email: "E-Mail-Adresse",
    submit: "Link anfordern",
    sending: "Wird gesendet…",
    sent: (email: string) =>
      `Falls für ${email} ein Konto besteht, wurde soeben ein Link dorthin gesendet. Er gilt einmal und läuft nach einer Stunde ab.`,
    failed: "Senden nicht möglich. Versuchen Sie es später erneut.",
    back: "Zurück zur Anmeldung",
  },
  newPassword: {
    title: "Neues Passwort",
    password: "Neues Passwort",
    hint: "Mindestens 8 Zeichen.",
    save: "Speichern",
    saved: "Passwort gespeichert. Sie sind angemeldet.",
    same: "Wählen Sie ein anderes Passwort als das bisherige.",
    failed: "Speichern nicht möglich. Versuchen Sie es später erneut.",
    close: "Schliessen",
  },
  account: {
    title: "Mein Konto",
    displayName: "Pseudonym",
    hint: "Für alle sichtbar, 2 bis 30 Zeichen.",
    save: "Speichern",
    saved: "Pseudonym gespeichert.",
    taken: "Dieses Pseudonym ist bereits vergeben.",
    invalid:
      "2 bis 30 Zeichen, ohne Leerzeichen am Anfang oder Ende und ohne «divers-» am Anfang. Einige Emojis werden nicht akzeptiert.",
    failed: "Speichern nicht möglich. Versuchen Sie es später erneut.",
    signOut: "Abmelden",
    currentPassword: "Aktuelles Passwort",
    newPassword: "Neues Passwort",
    newPasswordAgain: "Neues Passwort bestätigen",
    changePassword: "Passwort ändern",
    passwordSaved: "Passwort geändert.",
    wrongPassword: "Aktuelles Passwort falsch.",
    deleteAccount: "Mein Konto löschen",
    deleteTitle: "Ihr Konto löschen?",
    deleteExplain:
      "Ihre E-Mail-Adresse, Ihr Passwort und Ihr Pseudonym werden gelöscht, und Ihre Geräte werden abgemeldet. Ihre Pins und deren Verlauf bleiben auf der Karte, gezeichnet mit «divers-» und einer Nummer. Dies ist endgültig.",
    deleteConfirm: "Endgültig löschen",
    deleteKeep: "Konto behalten",
    deleteFailed: "Löschen nicht möglich. Versuchen Sie es später erneut.",
  },
};
