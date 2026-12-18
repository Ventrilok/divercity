import { Icon } from "../ui/Icon";
import type { FieldCheckProps } from "./usePasswordChecks";

/** The line under a checked field. It keeps its place when empty, so the button below never moves under a click. */
export function FieldCheck({ id, check }: { id: string; check: FieldCheckProps }) {
  const { state, message } = check;
  return (
    <p id={id} role="status" className="field-check" data-state={state}>
      {state !== "pending" && <Icon name={state === "met" ? "check" : "close"} />}
      {message}
    </p>
  );
}
