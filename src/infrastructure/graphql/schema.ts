import { createGraphQLError, createSchema } from 'graphql-yoga';
import type { Registration } from '../../application/auth/registration.types.js';
import type { RoomState } from '../../application/rooms/room-state.types.js';
import type { ScoreSubmission } from '../../application/scores/score-submission.types.js';
import { DomainError } from '../../domain/domain.error.js';
import type { ArcadeUseCases } from './arcade-use-cases.types.js';
import { readBearerToken } from './bearer-token.js';
import { typeDefs } from './type-defs.js';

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
