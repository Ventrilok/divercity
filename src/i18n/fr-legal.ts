import type { Section } from "./fr-about";

const UPDATED = "Mise à jour le 11\u00a0décembre 2026.";
const PFPDT = "https://www.edoeb.admin.ch/fr";

const privacy: readonly Section[] = [
  {
    title: "Qui est responsable",
    body: [
      [
        "DiverCity est tenu à titre privé par Pierre-Benoît Querton, en Suisse. Pour toute question sur vos données, écrivez à ",
        { contactAddress: true },
        ".",
      ],
    ],
  },
  {
    title: "Sans compte",
    body: [
      [
        "Vous consultez la carte et les épingles sans rien donner. DiverCity n’utilise ni mesure d’audience, ni publicité, ni cookie de suivi.",
      ],
      [
        "Comme pour tout site, les serveurs qui livrent les pages et les cartes voient l’adresse IP de votre appareil et la notent dans leurs journaux techniques\u00a0: voir «\u00a0Prestataires\u00a0».",
      ],
    ],
  },
  {
    title: "Avec un compte",
    body: [
      [
        { strong: "Adresse e-mail" },
        "\u00a0: elle sert à confirmer votre compte et à vous envoyer un lien si vous oubliez votre mot de passe. Elle n’est jamais affichée sur le site.",
      ],
      [
        { strong: "Mot de passe" },
        "\u00a0: il n’est gardé que sous une forme brouillée, qui ne permet pas de le relire.",
      ],
      [
        { strong: "Pseudonyme" },
        "\u00a0: il est public et signe les épingles que vous créez ou modifiez.",
      ],
      [
        { strong: "Épingles" },
        "\u00a0: chaque version est gardée avec son auteur et sa date. Les épingles en ligne sont visibles par tous, leur historique et les épingles supprimées par les plongeurs inscrits.",
      ],
    ],
  },
  {
    title: "Votre position",
    body: [
      [
        "Le bouton de position demande votre position à votre navigateur, seulement quand vous le touchez, pour centrer la carte sur vous. Elle n’est ni envoyée ni enregistrée, et n’entre jamais dans l’adresse de la page. Seul le centre de la carte, quand vous la déplacez vous-même, s’écrit dans l’adresse, pour qu’elle puisse être partagée.",
      ],
    ],
  },
  {
    title: "Dans votre navigateur",
    body: [
      [
        "Votre connexion, le thème clair ou sombre et l’état du menu sont gardés dans votre navigateur, pas chez nous. Ils disparaissent quand vous effacez les données du site.",
      ],
    ],
  },
  {
    title: "Prestataires",
    body: [
      [
        { strong: "Supabase" },
        "\u00a0: base de données et comptes, stockés à Zurich, en Suisse, par une entreprise américaine.",
      ],
      [{ strong: "Infomaniak" }, "\u00a0: hébergement du site et envoi des e-mails, en Suisse."],
      [
        { strong: "Cloudflare Turnstile" },
        "\u00a0: vérification anti-robot, sur les formulaires de compte seulement. Cette entreprise américaine voit votre adresse IP et des informations techniques sur votre navigateur.",
      ],
      [
        { strong: "swisstopo" },
        "\u00a0: les fonds de carte viennent directement des serveurs de la Confédération, qui voient votre adresse IP.",
      ],
    ],
  },
  {
    title: "Combien de temps",
    body: [
      [
        "Vos données de compte sont gardées tant que votre compte existe. Quand vous le supprimez depuis la page Profil, votre adresse e-mail, votre mot de passe et vos sessions sont effacés, et votre pseudonyme devient «\u00a0divers-\u00a0» suivi d’un numéro. Vos épingles et leur historique restent sur la carte sous ce nom\u00a0: ce sont des contenus de la communauté.",
      ],
      ["Les journaux techniques sont gardés par les prestataires, pour la durée qu’ils fixent."],
    ],
  },
  {
    title: "Vos droits",
    body: [
      [
        "La loi suisse sur la protection des données, et le règlement européen (RGPD) si vous vivez dans l’Union européenne, vous permettent de savoir quelles données nous avons sur vous, de les faire corriger ou effacer. Écrivez à ",
        { contactAddress: true },
        ". Vous changez vous-même votre pseudonyme et supprimez vous-même votre compte depuis la page Profil.",
      ],
      [
        "Vous pouvez aussi vous adresser au ",
        { link: "Préposé fédéral à la protection des données et à la transparence", url: PFPDT },
        ", ou à l’autorité de votre pays.",
      ],
    ],
  },
];

export const frLegal = {
  privacy: {
    intro: `Ce que DiverCity sait de vous, pourquoi, et ce que vous pouvez en faire. ${UPDATED}`,
    sections: privacy,
  },
};
