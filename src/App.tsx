import { useState } from "react";
import { AccountButton } from "./auth/AccountButton";
import { useScreen } from "./links/useScreen";
import { readMapLink, type LinkedView } from "./lib/map-link";
import type { Screen } from "./lib/routes";
import { BOUDRY } from "./map/site";
import { PinAdd } from "./pins/PinAdd";
import { usePinsPanel } from "./pins/usePinsPanel";
import { MapScreen } from "./screens/MapScreen";
import { PlainScreen } from "./screens/PlainScreen";
import { AppHeader } from "./shell/AppHeader";
import { MainNav } from "./shell/MainNav";
import { PhoneMenu } from "./shell/PhoneMenu";
import { SideMenu } from "./shell/SideMenu";
import { TabBar } from "./shell/TabBar";
import { ThemeButton } from "./theme/ThemeButton";
import { ThemeChoices } from "./theme/ThemeChoices";
import { useNarrowScreen } from "./useNarrowScreen";

type AppProps = { linkExpired: boolean; passwordRecovery: boolean };

// The screens of the application itself carry the side menu, or the tabs on a phone; Contact, À propos and the
// sign-in screens do not.
const IN_APP: ReadonlySet<Screen | null> = new Set<Screen>(["map", "pins", "profile"]);

// The pins and the last map view live here, above the screens, so changing screen loses neither.
export function App({ linkExpired, passwordRecovery }: AppProps) {
  const screen = useScreen();
  const [link] = useState(() => readMapLink(window.location.search));
  const board = usePinsPanel(BOUDRY.id, link.pinId);
  const [view, setView] = useState<LinkedView | null>(null);
  const narrow = useNarrowScreen();
  const add = board.add && <PinAdd place={narrow ? "tool" : "header"} {...board.add} />;
  const { load } = board.panel;
  const pinCount = load.status === "loaded" ? load.pins.length : null;

  return (
    <div className="app">
      <AppHeader
        nav={<MainNav screen={screen} />}
        addButton={screen === "map" && !narrow ? add : null}
        theme={<ThemeButton />}
        phoneMenu={<PhoneMenu screen={screen} theme={<ThemeChoices />} />}
        account={<AccountButton linkExpired={linkExpired} passwordRecovery={passwordRecovery} />}
      />
      <div className="app-main">
        {IN_APP.has(screen) && <SideMenu screen={screen} pinCount={pinCount} />}
        {screen === "map" ? (
          <MapScreen
            board={board}
            link={link}
            view={view}
            onViewChange={setView}
            addButton={narrow ? add : null}
          />
        ) : (
          <PlainScreen key={screen} screen={screen} />
        )}
      </div>
      {IN_APP.has(screen) && <TabBar screen={screen} pinCount={pinCount} />}
    </div>
  );
}
