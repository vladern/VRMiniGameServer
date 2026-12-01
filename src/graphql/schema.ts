import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { GraphQLError } from 'graphql';
import { createSchema } from 'graphql-yoga';
import type { InMemoryStore } from '../infrastructure/store.js';

const JWT_SECRET = process.env.JWT_SECRET || 'vr-minigames-dev-secret-change-in-prod';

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
    email: String!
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
    createdAt: String!
  }

  input RegisterInput {
    username: String!
    email: String!
    password: String!
  }

  input LoginInput {
    email: String!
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
  }

  type Mutation {
    register(input: RegisterInput!): AuthPayload!
    login(input: LoginInput!): AuthPayload!
    submitScore(input: SubmitScoreInput!): ScoreEntry!
    createRoom(gameId: ID!, hostName: String!): MatchRoom!
    joinRoom(roomId: ID!, guestName: String!): MatchRoom!
    updateRoomScore(roomId: ID!, playerName: String!, score: Int!): MatchRoom!
  }
`;

export function createExecutableSchema(store: InMemoryStore) {
  return createSchema({
    typeDefs,
    resolvers: {
      Query: {
        health: () => ({
          status: 'ok',
          version: '2.0.0',
          uptimeSeconds: store.getUptimeSeconds(),
          storageMode: 'in-memory-seeded',
        }),
        categories: () => store.listCategories(),
        games: () => store.listGames(),
        leaderboard: (_parent, args: { gameId: string; limit?: number }) =>
          store.getLeaderboard(args.gameId, args.limit ?? 10),
        rooms: (_parent, args: { gameId?: string }) => store.listRooms(args.gameId),
      },
      Mutation: {
        register: async (
          _parent,
          args: { input: { username: string; email: string; password: string } }
        ) => {
          const { username, email, password } = args.input;
          if (!username.trim() || !email.includes('@') || password.length < 6) {
            throw new GraphQLError('Invalid registration details (password must be at least 6 chars).');
          }
          if (store.findUserByEmail(email)) {
            throw new GraphQLError('An account with this email already exists.');
          }
          const hash = await bcrypt.hash(password, 8);
          const user = store.createUser(username, email, hash);
          const token = jwt.sign({ sub: user.id, email: user.email }, JWT_SECRET, { expiresIn: '7d' });
          return {
            token,
            user: { id: user.id, username: user.username, email: user.email },
          };
        },
        login: async (_parent, args: { input: { email: string; password: string } }) => {
          const { email, password } = args.input;
          const user = store.findUserByEmail(email);
          if (!user) {
            throw new GraphQLError('Invalid email or password.');
          }
          const valid = await bcrypt.compare(password, user.passwordHash);
          if (!valid) {
            throw new GraphQLError('Invalid email or password.');
          }
          const token = jwt.sign({ sub: user.id, email: user.email }, JWT_SECRET, { expiresIn: '7d' });
          return {
            token,
            user: { id: user.id, username: user.username, email: user.email },
          };
        },
        submitScore: (
          _parent,
          args: { input: { gameId: string; playerName: string; score: number; level?: number } }
        ) => {
          const game = store.getGameById(args.input.gameId);
          if (!game) {
            throw new GraphQLError(`Unknown game: ${args.input.gameId}`);
          }
          return store.addScore({
            gameId: game.id,
            playerName: args.input.playerName,
            score: args.input.score,
            level: args.input.level,
          });
        },
        createRoom: (_parent, args: { gameId: string; hostName: string }) => {
          const game = store.getGameById(args.gameId);
          if (!game) {
            throw new GraphQLError(`Unknown game: ${args.gameId}`);
          }
          return store.createRoom(game.id, args.hostName);
        },
        joinRoom: (_parent, args: { roomId: string; guestName: string }) => {
          try {
            return store.joinRoom(args.roomId, args.guestName);
          } catch (err) {
            throw new GraphQLError((err as Error).message);
          }
        },
        updateRoomScore: (
          _parent,
          args: { roomId: string; playerName: string; score: number }
        ) => {
          try {
            return store.updateRoomScore(args.roomId, args.playerName, args.score);
          } catch (err) {
            throw new GraphQLError((err as Error).message);
          }
        },
      },
    },
  });
}
