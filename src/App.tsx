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
import { useSearch } from "./screens/useSearch";
import { SearchField } from "./search/SearchField";
import { AppHeader } from "./shell/AppHeader";
import { PhoneMenu } from "./shell/PhoneMenu";
import { ProfileLink } from "./shell/ProfileLink";
import { SignInLink } from "./shell/SignInLink";
import { SideMenu } from "./shell/SideMenu";
import { TabBar } from "./shell/TabBar";
import { ThemeChoices } from "./theme/ThemeChoices";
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
  displayName: string | null;
  signedIn: boolean | undefined;
  onChooseLanguage: (language: Language) => void;
};

function Header(props: HeaderProps) {
  const { search, screen, passwordRecovery, displayName, signedIn, onChooseLanguage } = props;
  useAccountLanguage(props.account);
  useAccountCoordinateFormat(props.account);
  return (
    <AppHeader
      search={search}
      onChooseLanguage={onChooseLanguage}
      phoneMenu={<PhoneMenu screen={screen} theme={<ThemeChoices />} />}
      account={
        <AccountButton
          signedIn={signedIn}
          passwordRecovery={passwordRecovery}
          signInLink={<SignInLink screen={screen} />}
          profileLink={<ProfileLink screen={screen} displayName={displayName} />}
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

/** The account, its profile page, and what the header and the side menu show and change of it. */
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

// The pins, the last map view and the account live here, above the screens, so changing screen loses none of them.
export function App({ linkExpired, passwordRecovery }: AppProps) {
  // Every screen reads its text while drawing: a new language draws the whole tree again.
  useLanguage();
  const screen = useScreen();
  const [link] = useState(() => readMapLink(window.location.search));
  const sites = useSites();
  const board = usePinsPanel(link.pinId, sites);
  const lakes = useLakes();
  const search = useSearch(board.load, sites.sites, lakes);
  const [view, setView] = useState<LinkedView | null>(null);
  const pinCount = board.load.status === "loaded" ? board.load.pins.length : null;
  const { account, profile, diver } = useDiver();
  const expiredShown = useExpiredLink(linkExpired, screen);

  return (
    <div className="app">
      <Header
        search={<SearchField source={search.source} />}
        screen={screen}
        account={account}
        passwordRecovery={passwordRecovery}
        {...diver}
      />
      <div className="app-main">
        <SideMenu screen={screen} pinCount={pinCount} theme={<ThemeSelect />} {...diver} />
        <CurrentScreen
          screen={screen}
          map={
            <MapScreen
              board={board}
              lakes={lakes}
              sites={sites}
              signedIn={diver.signedIn}
              link={link}
              savedLayer={account?.mapView ?? null}
              view={view}
              onViewChange={setView}
              {...search.request}
            />
          }
          pins={<PinsScreen board={board} lakes={lakes} sites={sites.sites} />}
          profile={profile}
          linkExpired={expiredShown}
          pinCount={pinCount}
        />
      </div>
      <TabBar screen={screen} pinCount={pinCount} />
    </div>
  );
}
