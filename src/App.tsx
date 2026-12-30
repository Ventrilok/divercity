import { useState, type ReactNode } from "react";
import { AccountButton } from "./auth/AccountButton";
import { useAccount } from "./auth/useAccount";
import { useAccountCoordinateFormat } from "./auth/useAccountCoordinateFormat";
import { useAccountLanguage } from "./auth/useAccountLanguage";
import { setLanguage, useLanguage } from "./i18n/text";
import type { Language } from "./i18n/languages";
import { useScreen } from "./links/useScreen";
import { readMapLink, type LinkedView } from "./lib/map-link";
import type { Screen } from "./lib/routes";
import { savePreference, type Account } from "./data/session";
import { usePinsPanel } from "./pins/usePinsPanel";
import { useLakes } from "./sites/useLakes";
import { useSites } from "./sites/useSites";
import { MapScreen } from "./screens/MapScreen";
import { PinsScreen } from "./screens/PinsScreen";
import { AboutScreen } from "./screens/AboutScreen";
import { AuthScreen } from "./screens/AuthScreen";
import { ContactScreen } from "./screens/ContactScreen";
import { PlainScreen } from "./screens/PlainScreen";
import { PrivacyScreen } from "./screens/PrivacyScreen";
import { ProfileScreen } from "./screens/ProfileScreen";
import { TermsScreen } from "./screens/TermsScreen";
import { useDepthSource } from "./screens/useDepthSource";
import { useSearch } from "./screens/useSearch";
import { SearchField } from "./search/SearchField";
import { AppHeader } from "./shell/AppHeader";
import { SignInLink } from "./shell/SignInLink";
import { SideMenu } from "./shell/SideMenu";
import { TabBar } from "./shell/TabBar";
import { ThemeSelect } from "./theme/ThemeSelect";

type AppProps = { linkExpired: boolean; passwordRecovery: boolean };

type CurrentScreenProps = {
  screen: Screen | null;
  map: ReactNode;
  pins: ReactNode;
  profile: ReactNode;
  linkExpired: boolean;
  pinCount: number | null;
};

// The site's own pages, which need nothing from the application.
const PAGES: Partial<Record<Screen, () => ReactNode>> = {
  about: AboutScreen,
  contact: ContactScreen,
  privacy: PrivacyScreen,
  terms: TermsScreen,
};

/** The screen the address names; the map, the pins and the profile come ready, as they share state with the header. */
function CurrentScreen({ screen, map, pins, profile, linkExpired, pinCount }: CurrentScreenProps) {
  const Page = screen === null ? undefined : PAGES[screen];
  if (Page) return <Page />;
  switch (screen) {
    case "map":
      return map;
    case "pins":
      return pins;
    case "signIn":
    case "signUp":
    case "forgotPassword":
      return <AuthScreen page={screen} linkExpired={linkExpired} pinCount={pinCount} />;
    case "profile":
      return profile;
    default:
      return <PlainScreen />;
  }
}

type HeaderProps = {
  search: ReactNode;
  screen: Screen | null;
  account: Account | null | undefined;
  passwordRecovery: boolean;
  signedIn: boolean | undefined;
};

function Header(props: HeaderProps) {
  useAccountLanguage(props.account);
  useAccountCoordinateFormat(props.account);
  return (
    <AppHeader
      search={props.search}
      account={
        <AccountButton
          signedIn={props.signedIn}
          passwordRecovery={props.passwordRecovery}
          signInLink={<SignInLink screen={props.screen} />}
        />
      }
    />
  );
}

/** The expired link's message belongs to the sign-in page it opened: once the diver leaves it, it is gone. */
function useExpiredLink(linkExpired: boolean, screen: Screen | null): boolean {
  const [shown, setShown] = useState(linkExpired);
  if (shown && screen !== "signIn") setShown(false);
  return shown;
}

/** The account, its profile page, and what the menu shows and changes of it. */
function useDiver() {
  const { account, displayName, setDisplayName } = useAccount();
  const diver = {
    displayName,
    // `undefined` until the stored session has been read.
    signedIn: account === undefined ? undefined : account !== null,
    onChooseLanguage: (language: Language) => {
      setLanguage(language);
      // Signed in, the choice goes with the account to the diver's other devices.
      if (account) void savePreference({ language });
    },
  };
  const profile = (
    <ProfileScreen account={account} displayName={displayName} onRenamed={setDisplayName} />
  );
  return { account, profile, diver };
}

/** What the address says on arrival, then the site chosen on the map: the pins page's address names one too, which is not chosen there. */
function useArrival(screen: Screen | null) {
  const [link] = useState(() => readMapLink(window.location.search));
  const [chosenSiteId, onSiteChosen] = useState(screen === "map" ? link.siteId : null);
  return { link, siteChoice: { chosenSiteId, onSiteChosen } };
}

// The pins, the last map view and the account live here, above the screens, so changing screen loses none of them.
export function App({ linkExpired, passwordRecovery }: AppProps) {
  // Every screen reads its text while drawing: a new language draws the whole tree again.
  useLanguage();
  const screen = useScreen();
  const { link, siteChoice } = useArrival(screen);
  const sites = useSites();
  const lakes = useLakes();
  const board = usePinsPanel(link.pinId, { sites, lakes, depths: useDepthSource(lakes) });
  const search = useSearch(board.load, sites.sites, lakes.lakes);
  const [view, setView] = useState<LinkedView | null>(null);
  const pinCount = board.load.status === "loaded" ? board.load.pins.length : null;
  const { account, profile, diver } = useDiver();
  const expiredShown = useExpiredLink(linkExpired, screen);
  const menu = { screen, pinCount, theme: <ThemeSelect />, ...diver };

  return (
    <div className="app">
      <Header
        search={<SearchField source={search.source} />}
        screen={screen}
        account={account}
        passwordRecovery={passwordRecovery}
        signedIn={diver.signedIn}
      />
      <div className="app-main">
        <SideMenu {...menu} />
        <CurrentScreen
          screen={screen}
          map={
            <MapScreen
              board={board}
              lakes={lakes}
              sites={sites}
              {...siteChoice}
              signedIn={diver.signedIn}
              link={link}
              savedLayer={account?.mapView ?? null}
              view={view}
              onViewChange={setView}
              {...search.request}
            />
          }
          pins={<PinsScreen board={board} lakes={lakes.lakes} sites={sites.sites} />}
          profile={profile}
          linkExpired={expiredShown}
          pinCount={pinCount}
        />
      </div>
      <TabBar {...menu} />
    </div>
  );
}
