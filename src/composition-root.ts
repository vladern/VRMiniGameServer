import { PlayerAuthenticator } from './application/auth/player-authenticator.js';
import { PlayerRegistrar } from './application/auth/player-registrar.js';
import { CatalogFinder } from './application/catalog/catalog-finder.js';
import { HealthChecker } from './application/health/health-checker.js';
import { RoomCloser } from './application/rooms/room-closer.js';
import { RoomCreator } from './application/rooms/room-creator.js';
import { RoomFinder } from './application/rooms/room-finder.js';
import { RoomJoiner } from './application/rooms/room-joiner.js';
import { RoomScoreUpdater } from './application/rooms/room-score-updater.js';
import { RoomSignalPoster } from './application/rooms/room-signal-poster.js';
import { RoomStateSynchronizer } from './application/rooms/room-state-synchronizer.js';
import { LeaderboardFinder } from './application/scores/leaderboard-finder.js';
import { ScoreSubmitter } from './application/scores/score-submitter.js';
import { InMemoryRoomRepository } from './infrastructure/memory/in-memory-room.repository.js';
import { createInMemoryStorage } from './infrastructure/memory/in-memory-storage.js';
import { StaticGameCatalog } from './infrastructure/memory/static-game-catalog.js';
import { createNeonStorage } from './infrastructure/postgres/postgres-storage.js';
import { BcryptPasswordHasher } from './infrastructure/security/bcrypt-password-hasher.js';
import { JwtSessionTokens } from './infrastructure/security/jwt-session-tokens.js';
import type { PlayerStorage } from './infrastructure/storage.types.js';
import { randomRoomCodes } from './infrastructure/system/random-room-codes.js';
import { systemClock } from './infrastructure/system/system-clock.js';

const DEV_JWT_SECRET = 'vr-minigames-dev-secret-change-in-prod';

/** Uses Neon when DATABASE_URL is set, otherwise the seeded in-memory storage. */
export function createPlayerStorage(databaseUrl = process.env.DATABASE_URL): PlayerStorage {
  return databaseUrl ? createNeonStorage(databaseUrl) : createInMemoryStorage();
}

/** On its own because the health function must answer even when the storage is misconfigured. */
export function createHealthChecker(storageMode: string): HealthChecker {
  return new HealthChecker(storageMode, systemClock);
}

/** Wires every use case to its adapters. The only place that knows both sides. */
export function createArcade(storage: PlayerStorage = createPlayerStorage()) {
  const { users, scores } = storage;
  const catalog = new StaticGameCatalog();
  const rooms = new InMemoryRoomRepository(systemClock);
  const passwords = new BcryptPasswordHasher();
  const tokens = new JwtSessionTokens(process.env.JWT_SECRET || DEV_JWT_SECRET);

  return {
    healthChecker: createHealthChecker(storage.mode),
    catalogFinder: new CatalogFinder(catalog),
    playerRegistrar: new PlayerRegistrar(users, passwords, tokens),
    playerAuthenticator: new PlayerAuthenticator(users, passwords, tokens),
    leaderboardFinder: new LeaderboardFinder(scores),
    scoreSubmitter: new ScoreSubmitter(catalog, scores, tokens),
    roomCreator: new RoomCreator(catalog, rooms, randomRoomCodes, systemClock),
    roomFinder: new RoomFinder(rooms),
    roomJoiner: new RoomJoiner(rooms, systemClock),
    roomScoreUpdater: new RoomScoreUpdater(rooms, systemClock),
    roomStateSynchronizer: new RoomStateSynchronizer(rooms, systemClock),
    roomSignalPoster: new RoomSignalPoster(rooms, systemClock),
    roomCloser: new RoomCloser(rooms),
  };
}
