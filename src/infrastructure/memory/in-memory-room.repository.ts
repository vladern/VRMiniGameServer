import type { Clock } from '../../domain/ports/clock.port.js';
import type { RoomRepository } from '../../domain/ports/room-repository.port.js';
import { RoomNotFoundError } from '../../domain/room/room.errors.js';
import { isRoomStale, matchesRoomCode } from '../../domain/room/room.js';
import type { MatchRoom } from '../../domain/room/room.types.js';

/** Rooms live in this process only. `update` has no `await`, which is what makes it atomic. */
export class InMemoryRoomRepository implements RoomRepository {
  private rooms: MatchRoom[] = [];

  constructor(private readonly clock: Clock) {}

  async list(gameId?: string | null): Promise<MatchRoom[]> {
    this.pruneStale();
    return this.rooms.filter((room) => !gameId || room.gameId === gameId).reverse();
  }

  async find(code: string): Promise<MatchRoom | undefined> {
    this.pruneStale();
    return this.rooms.find((room) => matchesRoomCode(room, code));
  }

  async add(room: MatchRoom): Promise<MatchRoom> {
    this.pruneStale();
    this.rooms.push(room);
    return room;
  }

  async update(code: string, change: (room: MatchRoom) => MatchRoom): Promise<MatchRoom> {
    this.pruneStale();
    const index = this.rooms.findIndex((room) => matchesRoomCode(room, code));
    if (index === -1) throw new RoomNotFoundError(code);
    return (this.rooms[index] = change(this.rooms[index]));
  }

  async remove(code: string): Promise<boolean> {
    const index = this.rooms.findIndex((room) => matchesRoomCode(room, code));
    if (index === -1) return false;
    this.rooms.splice(index, 1);
    return true;
  }

  private pruneStale(): void {
    const now = this.clock.now().getTime();
    this.rooms = this.rooms.filter((room) => !isRoomStale(room, now));
  }
}
