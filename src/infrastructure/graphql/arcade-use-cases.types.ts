import type { PlayerAuthenticator } from '../../application/auth/player-authenticator.js';
import type { PlayerRegistrar } from '../../application/auth/player-registrar.js';
import type { CatalogFinder } from '../../application/catalog/catalog-finder.js';
import type { HealthChecker } from '../../application/health/health-checker.js';
import type { RoomCloser } from '../../application/rooms/room-closer.js';
import type { RoomCreator } from '../../application/rooms/room-creator.js';
import type { RoomFinder } from '../../application/rooms/room-finder.js';
import type { RoomJoiner } from '../../application/rooms/room-joiner.js';
import type { RoomScoreUpdater } from '../../application/rooms/room-score-updater.js';
import type { RoomSignalPoster } from '../../application/rooms/room-signal-poster.js';
import type { RoomStateSynchronizer } from '../../application/rooms/room-state-synchronizer.js';
import type { LeaderboardFinder } from '../../application/scores/leaderboard-finder.js';
import type { ScoreSubmitter } from '../../application/scores/score-submitter.js';

/** The use cases this API exposes. */
export interface ArcadeUseCases {
  healthChecker: HealthChecker;
  catalogFinder: CatalogFinder;
  playerRegistrar: PlayerRegistrar;
  playerAuthenticator: PlayerAuthenticator;
  leaderboardFinder: LeaderboardFinder;
  scoreSubmitter: ScoreSubmitter;
  roomCreator: RoomCreator;
  roomFinder: RoomFinder;
  roomJoiner: RoomJoiner;
  roomScoreUpdater: RoomScoreUpdater;
  roomStateSynchronizer: RoomStateSynchronizer;
  roomSignalPoster: RoomSignalPoster;
  roomCloser: RoomCloser;
}
