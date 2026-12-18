import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { createGraphQLError, createSchema } from 'graphql-yoga';
import type { InMemoryStore } from '../infrastructure/store.js';
import { UsernameTakenError, type PlayerRepository } from '../infrastructure/player-repository.js';

const JWT_SECRET = process.env.JWT_SECRET || 'vr-minigames-dev-secret-change-in-prod';

/** bcrypt work factor for new hashes; older hashes carry their own cost and still verify. */
export const BCRYPT_COST = 12;

export const typeDefs = /* GraphQL */ `
  type HealthStatus {
    status: String!
    version: String!
    uptimeSeconds: Int!
    storageMode: String!
  }

  type Category {
    id: ID!
    name: String!
    description: String!
  }

  type Game {
    id: ID!
    slug: String!
    title: String!
    description: String!
    category: String!
    players: String!
    controls: String!
    accentColor: String!
  }

  type PublicUser {
    id: ID!
    username: String!
    email: String
  }

  type AuthPayload {
    token: String!
    user: PublicUser!
  }

  type ScoreEntry {
    id: ID!
    gameId: ID!
    playerName: String!
    score: Int!
    level: Int!
    createdAt: String!
  }

  type MatchRoom {
    id: ID!
    gameId: ID!
    hostName: String!
    guestName: String
    status: String!
    hostScore: Int!
    guestScore: Int!
    hostState: String
    guestState: String
    hostSignal: String
    guestSignal: String
    createdAt: String!
    updatedAt: String!
  }

  input RegisterInput {
    username: String!
    password: String!
    email: String
  }

  input LoginInput {
    username: String!
    password: String!
  }

  input SubmitScoreInput {
    gameId: ID!
    playerName: String!
    score: Int!
    level: Int
  }

  type Query {
    health: HealthStatus!
    categories: [Category!]!
    games: [Game!]!
    leaderboard(gameId: ID!, limit: Int): [ScoreEntry!]!
    rooms(gameId: ID): [MatchRoom!]!
    room(roomId: ID!): MatchRoom
  }

  type Mutation {
    register(input: RegisterInput!): AuthPayload!
    login(input: LoginInput!): AuthPayload!
    submitScore(input: SubmitScoreInput!): ScoreEntry!
    createRoom(gameId: ID!, hostName: String!): MatchRoom!
    joinRoom(roomId: ID!, guestName: String!): MatchRoom!
    updateRoomScore(roomId: ID!, playerName: String!, score: Int!): MatchRoom!
    syncRoomState(roomId: ID!, role: String!, stateJson: String!, score: Int, status: String): MatchRoom!
    postRoomSignal(roomId: ID!, role: String!, signalJson: String!): MatchRoom!
    closeRoom(roomId: ID!): Boolean!
  }
`;

/** Returns the signed-in user from a `Bearer` token, or null for guests and bad tokens. */
export function readAuthUser(request?: Request): { id: string; username: string } | null {
  const header = request?.headers.get('authorization') ?? '';
  const token = header.startsWith('Bearer ') ? header.slice(7).trim() : '';
  if (!token) return null;
  try {
    const payload = jwt.verify(token, JWT_SECRET) as { sub?: string; username?: string };
    return payload.sub && payload.username ? { id: payload.sub, username: payload.username } : null;
  } catch {
    return null;
  }
}

export function createExecutableSchema(store: InMemoryStore, players: PlayerRepository) {
  return createSchema<{ request?: Request }>({
    typeDefs,
    resolvers: {
      Query: {
        health: () => ({
          status: 'ok',
          version: '2.0.0',
          uptimeSeconds: store.getUptimeSeconds(),
          storageMode: players.mode,
        }),
        categories: () => store.listCategories(),
        games: () => store.listGames(),
        leaderboard: (_parent, args: { gameId: string; limit?: number }) =>
          players.getLeaderboard(args.gameId, args.limit ?? 10),
        rooms: (_parent, args: { gameId?: string }) => store.listRooms(args.gameId),
        room: (_parent, args: { roomId: string }) => store.getRoom(args.roomId) ?? null,
      },
      Mutation: {
        register: async (
          _parent,
          args: { input: { username: string; password: string; email?: string } }
        ) => {
          const cleanUsername = args.input.username.trim();
          const { password, email } = args.input;
          if (!cleanUsername || !password) {
            throw createGraphQLError('Username and password are required.');
          }
          if (await players.findUserByUsername(cleanUsername)) {
            throw createGraphQLError('Username already exists.');
          }
          const hash = await bcrypt.hash(password, BCRYPT_COST);
          let user;
          try {
            user = await players.createUser(cleanUsername, hash, email);
          } catch (err) {
            if (err instanceof UsernameTakenError) throw createGraphQLError(err.message);
            throw err;
          }
          const token = jwt.sign({ sub: user.id, username: user.username }, JWT_SECRET, { expiresIn: '7d' });
          return {
            token,
            user: { id: user.id, username: user.username, email: user.email ?? null },
          };
        },
        login: async (_parent, args: { input: { username: string; password: string } }) => {
          const { username, password } = args.input;
          const user = await players.findUserByUsername(username);
          if (!user) {
            throw createGraphQLError('Invalid username or password.');
          }
          const valid = await bcrypt.compare(password, user.passwordHash);
          if (!valid) {
            throw createGraphQLError('Invalid username or password.');
          }
          const token = jwt.sign({ sub: user.id, username: user.username }, JWT_SECRET, { expiresIn: '7d' });
          return {
            token,
            user: { id: user.id, username: user.username, email: user.email ?? null },
          };
        },
        submitScore: (
          _parent,
          args: { input: { gameId: string; playerName: string; score: number; level?: number } },
          context
        ) => {
          const game = store.getGameById(args.input.gameId);
          if (!game) {
            throw createGraphQLError(`Unknown game: ${args.input.gameId}`);
          }
          const authUser = readAuthUser(context.request);
          return players.addScore({
            gameId: game.id,
            playerName: authUser?.username ?? args.input.playerName,
            userId: authUser?.id,
            score: args.input.score,
            level: args.input.level,
          });
        },
        createRoom: (_parent, args: { gameId: string; hostName: string }) => {
          const game = store.getGameById(args.gameId);
          if (!game) {
            throw createGraphQLError(`Unknown game: ${args.gameId}`);
          }
          return store.createRoom(game.id, args.hostName);
        },
        joinRoom: (_parent, args: { roomId: string; guestName: string }) => {
          try {
            return store.joinRoom(args.roomId, args.guestName);
          } catch (err) {
            throw createGraphQLError((err as Error).message);
          }
        },
        updateRoomScore: (
          _parent,
          args: { roomId: string; playerName: string; score: number }
        ) => {
          try {
            return store.updateRoomScore(args.roomId, args.playerName, args.score);
          } catch (err) {
            throw createGraphQLError((err as Error).message);
          }
        },
        syncRoomState: (
          _parent,
          args: {
            roomId: string;
            role: string;
            stateJson: string;
            score?: number;
            status?: string;
          }
        ) => {
          if (args.role !== 'host' && args.role !== 'guest') {
            throw createGraphQLError('Role must be "host" or "guest".');
          }
          const validStatus =
            args.status === 'WAITING' || args.status === 'PLAYING' || args.status === 'FINISHED'
              ? args.status
              : undefined;
          try {
            return store.syncRoomState(args.roomId, args.role, args.stateJson, args.score, validStatus);
          } catch (err) {
            throw createGraphQLError((err as Error).message);
          }
        },
        postRoomSignal: (_parent, args: { roomId: string; role: string; signalJson: string }) => {
          if (args.role !== 'host' && args.role !== 'guest') {
            throw createGraphQLError('Role must be "host" or "guest".');
          }
          try {
            return store.postRoomSignal(args.roomId, args.role, args.signalJson);
          } catch (err) {
            throw createGraphQLError((err as Error).message);
          }
        },
        closeRoom: (_parent, args: { roomId: string }) => store.closeRoom(args.roomId),
      },
    },
  });
}
