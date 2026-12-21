import { text } from "../i18n/text";
import { CardDepth } from "../ui/CardDepth";
import { depthText } from "../ui/depth-text";
import { SummaryCard } from "../ui/SummaryCard";
import { PinActions } from "./PinActions";
import { PinBadge } from "./PinBadge";
import type { PinSheetProps } from "./PinSheet";
import { ShareStatus } from "./ShareStatus";

/** The chosen pin's card: its type, its name, its site, its depth and where the depth comes from, and its actions. */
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
      actions={<PinActions {...props} />}
    >
      <CardDepth depth={pin.depthM === null ? null : depthText(pin)} source={pin.depthSource} />
      <ShareStatus status={shareStatus} />
    </SummaryCard>
  );
}
