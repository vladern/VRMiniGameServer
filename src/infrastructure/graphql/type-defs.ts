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
    partnerName: String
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
