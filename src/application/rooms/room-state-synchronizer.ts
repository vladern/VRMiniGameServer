import type { Clock } from '../../domain/ports/clock.port.js';
import type { RoomRepository } from '../../domain/ports/room-repository.port.js';
import { parseRoomRole, parseRoomStatus, syncRoom } from '../../domain/room/room.js';
import type { MatchRoom } from '../../domain/room/room.types.js';
import type { RoomState } from './room-state.types.js';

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
