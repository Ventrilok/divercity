import type { frScreens } from "./fr-screens";

export const enScreens: typeof frScreens = {
  nav: { label: "Main navigation" },
  pageTitle: (screen: string) => `${screen} · DiverCity`,
  screens: {
    titles: {
      pins: "Pins",
      signIn: "Sign in",
      signUp: "Sign up",
      forgotPassword: "Forgot password",
      profile: "Profile",
      contact: "Contact",
      about: "How it works",
      privacy: "Privacy",
      terms: "Terms of use",
    },
    notFound: {
      title: "Page not found",
      text: "There is no DiverCity page at this address.",
    },
    backToMap: "Back to the map",
  },
};
