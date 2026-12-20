import { text } from "../i18n/text";
import { depthText } from "../ui/depth-text";
import { SummaryCard } from "../ui/SummaryCard";
import { PinActions } from "./PinActions";
import { PinKind } from "./PinKind";
import type { PinSheetProps } from "./PinSheet";
import { ShareStatus } from "./ShareStatus";

/** The chosen pin's card: its type, its name, its site, its depth and where the depth comes from, and its actions. */
export function PinSummary(props: PinSheetProps & { onOpen: () => void }) {
  const { pin, siteName, shareStatus, onOpen, onClose } = props;
  return (
    <SummaryCard
      kind={<PinKind type={pin.type} />}
      name={pin.name}
      place={siteName}
      onOpen={onOpen}
      onClose={onClose}
      actions={<PinActions {...props} />}
    >
      <span className="number">{depthText(pin)}</span>
      {pin.depthM !== null && pin.depthSource && (
        <span data-source={pin.depthSource}>{text.depthSources[pin.depthSource]}</span>
      )}
      <ShareStatus status={shareStatus} />
    </SummaryCard>
  );
}
