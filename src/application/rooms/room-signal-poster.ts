import type { Clock } from '../../domain/ports/clock.port.js';
import type { RoomRepository } from '../../domain/ports/room-repository.port.js';
import { parseRoomRole, signalRoom } from '../../domain/room/room.js';
import type { MatchRoom } from '../../domain/room/room.types.js';

export class RoomSignalPoster {
  constructor(
    private readonly rooms: RoomRepository,
    private readonly clock: Clock
  ) {}

  async run(roomId: string, role: string, signalJson: string): Promise<MatchRoom> {
    const sender = parseRoomRole(role);
    return this.rooms.update(roomId, (room) => signalRoom(room, sender, signalJson, this.clock.now()));
  }
}
