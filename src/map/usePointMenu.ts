import type { RefObject } from "react";
import type { MapRef } from "react-map-gl/maplibre";
import { useMapMenu } from "./useMapMenu";
import { usePointItems, type PointActions } from "./usePointItems";
import { usePressMenu } from "./usePressMenu";

/**
 * The menu of a point of the map: a press asks for it, and it offers what `usePointItems` gives. A new menu,
 * a map move or a tap clears the status of the last place shared. `mapProps` are the press and move
 * handlers, to spread on the map.
 */
export function usePointMenu(
  mapRef: RefObject<MapRef | null>,
  setup: PointActions & { pressable: boolean },
) {
  const { pressable, ...actions } = setup;
  const place = usePointItems(mapRef, actions);
  const menu = useMapMenu();
  const press = usePressMenu((request) => {
    place.clearShare();
    menu.open(request);
  }, pressable);
  const request = menu.request;
  const items = request ? place.itemsAt(request.target.point) : [];
  // A placement or a measure takes the map over: no menu stays open on it, nor the status of a shared place.
  if (request && !pressable) menu.close();
  if (place.shareStatus && !pressable) place.clearShare();
  // The pressed point is marked from the moment a finger holds it until the menu closes.
  const asked = request?.target.kind === "point" ? request.target.point : null;
  const onMoveStart = () => {
    menu.close();
    place.clearShare();
  };
  return {
    mapProps: { ...press.props, onMoveStart },
    held: press.held,
    menu: { request, items, point: press.held ?? asked, close: menu.close },
    shareStatus: place.shareStatus,
    clearShare: place.clearShare,
  };
}
