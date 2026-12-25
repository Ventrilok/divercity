import { text } from "../i18n/text";
import { CardDepth } from "../ui/CardDepth";
import { depthText } from "../ui/depth-text";
import { SummaryCard } from "../ui/SummaryCard";
import { PinActions } from "./PinActions";
import { PinBadge } from "./PinBadge";
import type { PinSheetProps } from "./PinSheet";
import { ShareStatus } from "./ShareStatus";

/**
 * The chosen pin's card: its type, name, site, depth, sightings, the start of its description, and its icons:
 * measure and link, with « Je l'ai vue » between them for a diver. Editing waits in the whole sheet.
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
      <CardDepth depth={pin.depthM === null ? null : depthText(pin)} badge={props.sighting.badge} />
      {pin.note.trim() && <p className="card-note">{pin.note.trim()}</p>}
      <ShareStatus status={shareStatus} />
    </SummaryCard>
  );
}
