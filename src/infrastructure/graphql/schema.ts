import { createGraphQLError, createSchema } from 'graphql-yoga';
import type { CatalogFinder } from '../../application/catalog/catalog-finder.js';
import type { HealthChecker } from '../../application/health/health-checker.js';
import type { LeaderboardFinder } from '../../application/scores/leaderboard-finder.js';
import type { PlayerAuthenticator } from '../../application/auth/player-authenticator.js';
import type { PlayerRegistrar, Registration } from '../../application/auth/player-registrar.js';
import type { RoomCloser } from '../../application/rooms/room-closer.js';
import type { RoomCreator } from '../../application/rooms/room-creator.js';
import type { RoomFinder } from '../../application/rooms/room-finder.js';
import type { RoomJoiner } from '../../application/rooms/room-joiner.js';
import type { RoomScoreUpdater } from '../../application/rooms/room-score-updater.js';
import type { RoomSignalPoster } from '../../application/rooms/room-signal-poster.js';
import type { RoomState, RoomStateSynchronizer } from '../../application/rooms/room-state-synchronizer.js';
import type { ScoreSubmission, ScoreSubmitter } from '../../application/scores/score-submitter.js';
import { DomainError } from '../../domain/domain.error.js';
import { typeDefs } from './type-defs.js';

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

export function readBearerToken(request?: Request): string | null {
  const header = request?.headers.get('authorization') ?? '';
  return (header.startsWith('Bearer ') && header.slice(7).trim()) || null;
}

/** Shows broken rules to the client. Yoga hides any other error, so internals don't leak. */
async function expose<T>(run: () => Promise<T>): Promise<T> {
  try {
    return await run();
  } catch (err) {
    if (err instanceof DomainError) throw createGraphQLError(err.message);
    throw err;
  }
}

export function createExecutableSchema(arcade: ArcadeUseCases) {
  return createSchema<{ request?: Request }>({
    typeDefs,
    resolvers: {
      Query: {
        health: () => arcade.healthChecker.run(),
        categories: () => arcade.catalogFinder.categories(),
        games: () => arcade.catalogFinder.games(),
        leaderboard: (_parent, args: { gameId: string; limit?: number }) =>
          arcade.leaderboardFinder.run(args.gameId, args.limit),
        rooms: (_parent, args: { gameId?: string }) => arcade.roomFinder.list(args.gameId),
        room: (_parent, args: { roomId: string }) => arcade.roomFinder.run(args.roomId),
      },
      Mutation: {
        register: (_parent, args: { input: Registration }) => expose(() => arcade.playerRegistrar.run(args.input)),
        login: (_parent, args: { input: { username: string; password: string } }) =>
          expose(() => arcade.playerAuthenticator.run(args.input.username, args.input.password)),
        submitScore: (_parent, args: { input: ScoreSubmission }, context) =>
          expose(() => arcade.scoreSubmitter.run(args.input, readBearerToken(context.request))),
        createRoom: (_parent, args: { gameId: string; hostName: string }) =>
          expose(() => arcade.roomCreator.run(args.gameId, args.hostName)),
        joinRoom: (_parent, args: { roomId: string; guestName: string }) =>
          expose(() => arcade.roomJoiner.run(args.roomId, args.guestName)),
        updateRoomScore: (_parent, args: { roomId: string; playerName: string; score: number }) =>
          expose(() => arcade.roomScoreUpdater.run(args.roomId, args.playerName, args.score)),
        syncRoomState: (_parent, args: { roomId: string } & RoomState) =>
          expose(() => arcade.roomStateSynchronizer.run(args.roomId, args)),
        postRoomSignal: (_parent, args: { roomId: string; role: string; signalJson: string }) =>
          expose(() => arcade.roomSignalPoster.run(args.roomId, args.role, args.signalJson)),
        closeRoom: (_parent, args: { roomId: string }) => arcade.roomCloser.run(args.roomId),
      },
    },
  });
}
