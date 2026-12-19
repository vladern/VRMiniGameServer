import { createYoga } from 'graphql-yoga';
import type { ArcadeUseCases } from './arcade-use-cases.types.js';
import { createExecutableSchema } from './schema.js';

export function buildYogaServer(arcade: ArcadeUseCases) {
  return createYoga({
    schema: createExecutableSchema(arcade),
    graphqlEndpoint: '/graphql',
    landingPage: false,
    graphiql: {
      title: 'VR MiniGames Multiplayer — GraphQL API',
      defaultQuery: /* GraphQL */ `
query Overview {
  health {
    status
    version
    uptimeSeconds
  }
  games {
    id
    title
    players
  }
  leaderboard(gameId: "neon-tetris", limit: 5) {
    playerName
    score
    level
  }
}
      `.trim(),
    },
    cors: {
      origin: '*',
      methods: ['GET', 'POST', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization'],
    },
  });
}
