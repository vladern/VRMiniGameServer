# VR MiniGames Server

Modern TypeScript **GraphQL API** powering the [VR MiniGames Client](https://github.com/vladern/VRMiniGamesClient) — upgraded from legacy Apollo v2 / Node 14 / Mongoose 5 to **TypeScript 5.8 (ESM)**, **GraphQL Yoga v5**, **Vitest**, and zero-config **Vercel Serverless** deployment.

## Client–Server Architecture

```mermaid
flowchart LR
  subgraph Client["VRMiniGamesClient (Angular 22 + Signals)"]
    Hub["Arcade Hub & Auth"]
    Tetris["Cyber Blocks Engine"]
    Pong["Cyber Volley Engine (1P AI / 2P)"]
    Gateway["GraphQL Gateway (with Offline Fallback)"]
    Hub --> Gateway
    Tetris --> Gateway
    Pong --> Gateway
  end

  subgraph Server["VRMiniGameServer (GraphQL Yoga v5)"]
    Endpoint["POST /graphql · GET /health"]
    Resolvers["Infrastructure: GraphQL schema & resolvers"]
    UseCases["Application: auth, scores, rooms, catalog, health"]
    Ports["Domain: rules and ports"]
    Adapters["Infrastructure: Postgres, memory, bcrypt, JWT"]
    Endpoint --> Resolvers --> UseCases --> Ports
    Adapters -. implements .-> Ports
  end

  Gateway -- "HTTPS JSON / GraphQL" --> Endpoint
```

The folders and the dependency rule are in [ARCHITECTURE.md](ARCHITECTURE.md).

## Features

- **GraphQL API (`/graphql` + GraphiQL Playground):**
  - `health`, `games`, `categories`
  - `register`, `login` (bcrypt + JWT; demo account: `demo@vrmg.dev` / `demo1234`)
  - `leaderboard(gameId, limit)` & `submitScore`
  - `rooms(gameId)`, `createRoom`, `joinRoom`, `updateRoomScore`
- **Dual Runtime:** Runs identically on local Node.js (`src/server.ts`) and Vercel Serverless Functions (`api/graphql.ts`).
- **Automated Tests:** Full Vitest integration suite against the executable GraphQL schema.

## Local Development

```bash
npm install
npm run dev       # http://localhost:3333/graphql
npm run lint      # ESLint, including the architecture boundaries
npm run typecheck # Strict TypeScript check
npm test          # Vitest integration suite
npm run build     # Compile to dist/
npm start         # Run the compiled server
```

## Deployment (Vercel)

Configured via `vercel.json` (`/graphql` → `api/graphql.ts`, `/health` → `api/health.ts`). Import the repository in Vercel with default settings (zero external database required to demo).

## Storage

Users and scores are stored in **Neon Postgres** when `DATABASE_URL` is set; without it the server falls back to the seeded in-memory store (rooms always live in memory). Tables are created on first use (`CREATE TABLE IF NOT EXISTS`, see `src/infrastructure/postgres/postgres-database.ts`).

Environment variables (Vercel → Project → Settings → Environment Variables):

- `DATABASE_URL` — Neon connection string (pooled), e.g. `postgresql://user:pass@ep-xxx-pooler.region.aws.neon.tech/neondb?sslmode=require`.
- `JWT_SECRET` — long random string; required in production so tokens can't be forged.

`submitScore` links the score to the signed-in player when the request carries `Authorization: Bearer <token>` (the token's username replaces `playerName`); guests keep sending `playerName`.

Libraries: `@neondatabase/serverless` (MIT), `@electric-sql/pglite` (Apache-2.0, dev only: in-process Postgres for tests).
