import { UnknownGameError } from '../../domain/catalog/unknown-game.error.js';
import type { Clock } from '../../domain/ports/clock.port.js';
import type { GameCatalog } from '../../domain/ports/game-catalog.port.js';
import type { RoomCodeGenerator } from '../../domain/ports/room-code-generator.port.js';
import type { RoomRepository } from '../../domain/ports/room-repository.port.js';
import { openRoom } from '../../domain/room/room.js';
import type { MatchRoom } from '../../domain/room/room.types.js';

export class RoomCreator {
  constructor(
    private readonly catalog: GameCatalog,
    private readonly rooms: RoomRepository,
    private readonly codes: RoomCodeGenerator,
    private readonly clock: Clock
  ) {}

  async run(gameId: string, hostName: string): Promise<MatchRoom> {
    const game = await this.catalog.findGame(gameId);
    if (!game) throw new UnknownGameError(gameId);
    return this.rooms.add(openRoom(this.codes.next(), game.id, hostName, this.clock.now()));
  }
}
