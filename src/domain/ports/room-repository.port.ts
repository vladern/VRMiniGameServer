import type { MatchRoom } from '../room/room.types.js';

/** Stale rooms count as missing. Codes are matched with `matchesRoomCode`. */
export interface RoomRepository {
  /** Newest first. */
  list(gameId?: string | null): Promise<MatchRoom[]>;
  find(code: string): Promise<MatchRoom | undefined>;
  add(room: MatchRoom): Promise<MatchRoom>;
  /**
   * Replaces a room with the result of `change` in one atomic step, so two guests can't take the same seat.
   * Keeps the room as it was when `change` throws, and throws `RoomNotFoundError` when there is no such room.
   */
  update(code: string, change: (room: MatchRoom) => MatchRoom): Promise<MatchRoom>;
  /** False when there was nothing to remove. */
  remove(code: string): Promise<boolean>;
}
