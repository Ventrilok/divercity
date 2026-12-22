import { text } from "../i18n/text";
import { CardDepth } from "../ui/CardDepth";
import { depthText } from "../ui/depth-text";
import { SummaryCard } from "../ui/SummaryCard";
import { PinActions } from "./PinActions";
import { PinBadge } from "./PinBadge";
import type { PinSheetProps } from "./PinSheet";
import { ShareStatus } from "./ShareStatus";

/**
 * The chosen pin's card: its type, name, site, depth and where it comes from, the start of its description, and two
 * icons: measure and link. Editing waits in the whole sheet.
 */
export function PinSummary(props: PinSheetProps & { onOpen: () => void }) {
  const { pin, siteName, shareStatus, onOpen, onClose } = props;
  return (
    <SummaryCard
      badge={<PinBadge type={pin.type} />}
      kind={text.pinTypes[pin.type]}
      name={pin.name}
      place={siteName}
      onOpen={onOpen}
      onClose={onClose}
      actions={<PinActions {...props} actions={null} />}
    >
      <CardDepth depth={pin.depthM === null ? null : depthText(pin)} source={pin.depthSource} />
      {pin.note.trim() && <p className="card-note">{pin.note.trim()}</p>}
      <ShareStatus status={shareStatus} />
    </SummaryCard>
  );
}
