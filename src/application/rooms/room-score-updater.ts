import type { Clock } from '../../domain/ports/clock.port.js';
import type { RoomRepository } from '../../domain/ports/room-repository.port.js';
import { type MatchRoom, scoreRoom } from '../../domain/room/room.js';

export class RoomScoreUpdater {
  constructor(
    private readonly rooms: RoomRepository,
    private readonly clock: Clock
  ) {}

  async run(roomId: string, playerName: string, score: number): Promise<MatchRoom> {
    return this.rooms.update(roomId, (room) => scoreRoom(room, playerName, score, this.clock.now()));
  }
}
