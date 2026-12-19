import type { RoomRepository } from '../../domain/ports/room-repository.port.js';

export class RoomCloser {
  constructor(private readonly rooms: RoomRepository) {}

  run(roomId: string): Promise<boolean> {
    return this.rooms.remove(roomId);
  }
}
