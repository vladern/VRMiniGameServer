import type { RoomRepository } from '../../domain/ports/room-repository.port.js';
import type { MatchRoom } from '../../domain/room/room.types.js';

export class RoomFinder {
  constructor(private readonly rooms: RoomRepository) {}

  list(gameId?: string | null): Promise<MatchRoom[]> {
    return this.rooms.list(gameId);
  }

  async run(roomId: string): Promise<MatchRoom | null> {
    return (await this.rooms.find(roomId)) ?? null;
  }
}
