import type { Pin } from "../data/pin-row";
import { text } from "../i18n/text";
import type { ShareStatus as Status } from "../lib/share-or-copy";
import { depthText } from "../ui/depth-text";
import { SummaryCard } from "../ui/SummaryCard";
import { PinKind } from "./PinKind";
import { ShareStatus } from "./ShareStatus";

type Props = {
  pin: Pin;
  /** `null` until the sites are read. */
  siteName: string | null;
  onOpen: () => void;
  /** `null` for a visitor. */
  onEdit: (() => void) | null;
  /** How the last share of this pin went, from its menu. */
  shareStatus: Status;
  onClose: () => void;
};

/** The chosen pin's short card: its type, its name, its site, its depth and where the depth comes from. */
export function PinSummary({ pin, siteName, shareStatus, ...card }: Props) {
  return (
    <SummaryCard kind={<PinKind type={pin.type} />} name={pin.name} place={siteName} {...card}>
      <span className="number">{depthText(pin)}</span>
      {pin.depthM !== null && pin.depthSource && (
        <span data-source={pin.depthSource}>{text.depthSources[pin.depthSource]}</span>
      )}
      <ShareStatus status={shareStatus} />
    </SummaryCard>
  );
}
