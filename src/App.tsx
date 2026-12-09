import { useState } from "react";
import { AccountButton } from "./auth/AccountButton";
import { useScreen } from "./links/useScreen";
import { readMapLink, type LinkedView } from "./lib/map-link";
import { BOUDRY } from "./map/site";
import { PinAdd } from "./pins/PinAdd";
import { usePinsPanel } from "./pins/usePinsPanel";
import { MapScreen } from "./screens/MapScreen";
import { PlainScreen } from "./screens/PlainScreen";
import { AppHeader } from "./shell/AppHeader";
import { MainNav } from "./shell/MainNav";
import { ThemeButton } from "./theme/ThemeButton";
import { useNarrowScreen } from "./useNarrowScreen";

type AppProps = { linkExpired: boolean; passwordRecovery: boolean };

// The pins and the last map view live here, above the screens, so changing screen loses neither.
export function App({ linkExpired, passwordRecovery }: AppProps) {
  const screen = useScreen();
  const [link] = useState(() => readMapLink(window.location.search));
  const board = usePinsPanel(BOUDRY.id, link.pinId);
  const [view, setView] = useState<LinkedView | null>(null);
  const narrow = useNarrowScreen();
  const add = board.add && <PinAdd place={narrow ? "tool" : "header"} {...board.add} />;

  return (
    <div className="app">
      <AppHeader
        nav={<MainNav screen={screen} />}
        addButton={screen === "map" && !narrow ? add : null}
        theme={<ThemeButton />}
        account={<AccountButton linkExpired={linkExpired} passwordRecovery={passwordRecovery} />}
      />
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
  );
}
