import { useState, type ReactNode } from "react";
import { AccountButton } from "./auth/AccountButton";
import { useScreen } from "./links/useScreen";
import { readMapLink, type LinkedView } from "./lib/map-link";
import type { Screen } from "./lib/routes";
import { BOUDRY } from "./map/site";
import { usePinsPanel } from "./pins/usePinsPanel";
import { MapScreen } from "./screens/MapScreen";
import { PinsScreen } from "./screens/PinsScreen";
import { AboutScreen } from "./screens/AboutScreen";
import { AuthScreen } from "./screens/AuthScreen";
import { ContactScreen } from "./screens/ContactScreen";
import { PlainScreen } from "./screens/PlainScreen";
import { AppHeader } from "./shell/AppHeader";
import { MainNav } from "./shell/MainNav";
import { PhoneMenu } from "./shell/PhoneMenu";
import { SignInLink } from "./shell/SignInLink";
import { SideMenu } from "./shell/SideMenu";
import { TabBar } from "./shell/TabBar";
import { ThemeButton } from "./theme/ThemeButton";
import { ThemeChoices } from "./theme/ThemeChoices";

type AppProps = { linkExpired: boolean; passwordRecovery: boolean };

// The screens of the application itself carry the side menu, or the tabs on a phone; Contact, À propos and the
// sign-in screens do not.
const IN_APP: ReadonlySet<Screen | null> = new Set<Screen>(["map", "pins", "profile"]);

type CurrentScreenProps = {
  screen: Screen | null;
  map: ReactNode;
  pins: ReactNode;
  linkExpired: boolean;
  pinCount: number | null;
};

/** The screen the address names; the map and the pins come ready, as they share the pins and the view. */
function CurrentScreen({ screen, map, pins, linkExpired, pinCount }: CurrentScreenProps) {
  switch (screen) {
    case "map":
      return map;
    case "pins":
      return pins;
    case "about":
      return <AboutScreen />;
    case "contact":
      return <ContactScreen />;
    case "signIn":
    case "signUp":
    case "forgotPassword":
      return <AuthScreen page={screen} linkExpired={linkExpired} pinCount={pinCount} />;
    default:
      return <PlainScreen key={screen} screen={screen} />;
  }
}

// The pins and the last map view live here, above the screens, so changing screen loses neither.
export function App({ linkExpired, passwordRecovery }: AppProps) {
  const screen = useScreen();
  const [link] = useState(() => readMapLink(window.location.search));
  const board = usePinsPanel(BOUDRY.id, link.pinId);
  const [view, setView] = useState<LinkedView | null>(null);
  const { load } = board.panel;
  const pinCount = load.status === "loaded" ? load.pins.length : null;

  return (
    <div className="app">
      <AppHeader
        nav={<MainNav screen={screen} />}
        theme={<ThemeButton />}
        phoneMenu={<PhoneMenu screen={screen} theme={<ThemeChoices />} />}
        account={
          <AccountButton
            passwordRecovery={passwordRecovery}
            signInLink={<SignInLink screen={screen} />}
          />
        }
      />
      <div className="app-main">
        {IN_APP.has(screen) && <SideMenu screen={screen} pinCount={pinCount} />}
        <CurrentScreen
          screen={screen}
          map={<MapScreen board={board} link={link} view={view} onViewChange={setView} />}
          pins={<PinsScreen board={board} />}
          linkExpired={linkExpired}
          pinCount={pinCount}
        />
      </div>
      {IN_APP.has(screen) && <TabBar screen={screen} pinCount={pinCount} />}
    </div>
  );
}
