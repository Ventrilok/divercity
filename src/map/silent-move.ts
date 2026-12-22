/** Event data for a move that the address must not record: the position button centres the map on the diver. */
export const SILENT_MOVE = { silentMove: true } as const;

export const isSilentMove = (event: object): boolean => "silentMove" in event;

/** Event data for a move the map makes around an open card or panel: after a silent one, it stays out of the address. */
export const ADJUSTMENT = { adjustment: true } as const;

export const isAdjustment = (event: object): boolean => "adjustment" in event;
