/** Event data for a move that the address must not record: the position button centres the map on the diver. */
export const SILENT_MOVE = { silentMove: true } as const;

export const isSilentMove = (event: object): boolean => "silentMove" in event;
