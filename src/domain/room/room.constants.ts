/** A host waiting longer than this has most likely left without closing the room. */
export const WAITING_ROOM_TTL_MS = 10 * 60 * 1000;

/** Matches sync their state while they run, so a silent one is over. */
export const MATCH_ROOM_TTL_MS = 30 * 60 * 1000;
