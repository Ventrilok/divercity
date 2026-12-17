import { useEffect, useState, type ReactNode } from "react";
import { AccountButton } from "./auth/AccountButton";
import { useAccount } from "./auth/useAccount";
import { useAccountCoordinateFormat } from "./auth/useAccountCoordinateFormat";
import { useAccountLanguage } from "./auth/useAccountLanguage";
import { setLanguage, useLanguage } from "./i18n/text";
import { useScreen } from "./links/useScreen";
import { readMapLink, type LinkedView } from "./lib/map-link";
import type { Screen } from "./lib/routes";
import { listLakes } from "./data/lakes-repository";
import { saveLanguage, type Account } from "./data/session";
import type { LakeTiles } from "./lib/lake-tiles";
import { usePinsPanel } from "./pins/usePinsPanel";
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
import { AppHeader } from "./shell/AppHeader";
import { MainNav } from "./shell/MainNav";
import { PhoneMenu } from "./shell/PhoneMenu";
import { ProfileLink } from "./shell/ProfileLink";
import { SignInLink } from "./shell/SignInLink";
import { SideMenu } from "./shell/SideMenu";
import { TabBar } from "./shell/TabBar";
import { ThemeButton } from "./theme/ThemeButton";
import { ThemeChoices } from "./theme/ThemeChoices";

type AppProps = { linkExpired: boolean; passwordRecovery: boolean };

// The screens of the application itself carry the side menu, or the tabs on a phone; Contact, À propos, the rules
// and the sign-in screens do not.
const IN_APP: ReadonlySet<Screen | null> = new Set<Screen>(["map", "pins", "profile"]);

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
  screen: Screen | null;
  account: Account | null | undefined;
  passwordRecovery: boolean;
  displayName: string | null;
};

function Header({ screen, account, passwordRecovery, displayName }: HeaderProps) {
  useAccountLanguage(account);
  useAccountCoordinateFormat(account);
  return (
    <AppHeader
      nav={<MainNav screen={screen} />}
      theme={<ThemeButton />}
      onChooseLanguage={(language) => {
        setLanguage(language);
        // Signed in, the choice goes with the account to the diver's other devices.
        if (account) void saveLanguage(language);
      }}
      phoneMenu={<PhoneMenu screen={screen} theme={<ThemeChoices />} />}
      account={
        <AccountButton
          signedIn={account === undefined ? undefined : account !== null}
          passwordRecovery={passwordRecovery}
          signInLink={<SignInLink screen={screen} />}
          profileLink={<ProfileLink screen={screen} displayName={displayName} />}
        />
      }
    />
  );
}

// The pins, the last map view and the account live here, above the screens, so changing screen loses none of them.
export function App({ linkExpired, passwordRecovery }: AppProps) {
  // Every screen reads its text while drawing: a new language draws the whole tree again.
  useLanguage();
  const screen = useScreen();
  const [link] = useState(() => readMapLink(window.location.search));
  const sites = useSites();
  const board = usePinsPanel(link.pinId, sites);
  // Read once; until it arrives the map shows the basemap alone.
  const [lakes, setLakes] = useState<readonly LakeTiles[]>([]);
  useEffect(() => {
    void listLakes().then((read) => read && setLakes(read));
  }, []);
  const [view, setView] = useState<LinkedView | null>(null);
  const pinCount = board.load.status === "loaded" ? board.load.pins.length : null;
  const { account, displayName, setDisplayName } = useAccount();
  // The expired link's message belongs to the sign-in page it opened: once the diver leaves it, it is gone.
  const [expiredShown, setExpiredShown] = useState(linkExpired);
  if (expiredShown && screen !== "signIn") setExpiredShown(false);

  return (
    <div className="app">
      <Header
        screen={screen}
        account={account}
        passwordRecovery={passwordRecovery}
        displayName={displayName}
      />
      <div className="app-main">
        {IN_APP.has(screen) && <SideMenu screen={screen} pinCount={pinCount} />}
        <CurrentScreen
          screen={screen}
          map={
            <MapScreen
              board={board}
              lakes={lakes}
              sites={sites}
              signedIn={account === undefined ? undefined : account !== null}
              link={link}
              view={view}
              onViewChange={setView}
            />
          }
          pins={<PinsScreen board={board} lakes={lakes} sites={sites.sites} />}
          profile={
            <ProfileScreen account={account} displayName={displayName} onRenamed={setDisplayName} />
          }
          linkExpired={expiredShown}
          pinCount={pinCount}
        />
      </div>
      {IN_APP.has(screen) && <TabBar screen={screen} pinCount={pinCount} />}
    </div>
  );
}
