import { createYoga } from 'graphql-yoga';
import { defaultStore, type InMemoryStore } from '../infrastructure/store.js';
import { createExecutableSchema } from './schema.js';

export function buildYogaServer(store: InMemoryStore = defaultStore) {
  return createYoga({
    schema: createExecutableSchema(store),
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
