import { useState } from "react";
import type { Wgs84 } from "../lib/coords";

/** What the menu was asked on: a point of the map, or a pin, its name and its exact point. */
export type MenuTarget =
  { kind: "point"; point: Wgs84 } | { kind: "pin"; pinId: string; name: string; point: Wgs84 };

/** A menu asked on a target, `at` in pixels inside the map. */
export type MenuRequest = { target: MenuTarget; at: { x: number; y: number } };

/** The menu open on the map, if any. A new request replaces the open one: there is never more than one. */
export function useMapMenu() {
  const [request, setRequest] = useState<MenuRequest | null>(null);
  return {
    request,
    open: (next: MenuRequest) => setRequest(next),
    close: () => setRequest(null),
  };
}
