import type { Clock } from '../../domain/ports/clock.port.js';
import type { RoomRepository } from '../../domain/ports/room-repository.port.js';
import { type MatchRoom, parseRoomRole, parseRoomStatus, syncRoom } from '../../domain/room/room.js';

/** As sent by a client, so the role and the status still need checking. */
export interface RoomState {
  role: string;
  stateJson: string;
  score?: number | null;
  status?: string | null;
}

export class RoomStateSynchronizer {
  constructor(
    private readonly rooms: RoomRepository,
    private readonly clock: Clock
  ) {}

  async run(roomId: string, state: RoomState): Promise<MatchRoom> {
    const sync = {
      role: parseRoomRole(state.role),
      stateJson: state.stateJson,
      score: state.score,
      status: parseRoomStatus(state.status),
    };
    return this.rooms.update(roomId, (room) => syncRoom(room, sync, this.clock.now()));
  }
}
