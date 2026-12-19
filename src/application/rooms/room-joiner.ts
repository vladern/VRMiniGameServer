import type { Clock } from '../../domain/ports/clock.port.js';
import type { RoomRepository } from '../../domain/ports/room-repository.port.js';
import { type MatchRoom, joinRoom } from '../../domain/room/room.js';

export class RoomJoiner {
  constructor(
    private readonly rooms: RoomRepository,
    private readonly clock: Clock
  ) {}

  async run(roomId: string, guestName: string): Promise<MatchRoom> {
    return this.rooms.update(roomId, (room) => joinRoom(room, guestName, this.clock.now()));
  }
}
