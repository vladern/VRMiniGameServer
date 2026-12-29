# Architecture

Hexagonal architecture (ports and adapters), with the same layers and rules as the client and as the projects generated
by [create-fe-arch](https://github.com/vladern/frontend-arch-cli).

```text
api/                  Vercel functions, thin entry points
src/
  server.ts           Local Node entry point
  composition-root.ts Joins use cases with adapters
  domain/             Entities, rules and errors: catalog, player, score, room
    ports/            What the application needs from the outside world
  application/        Use cases: auth, catalog, health, rooms, scores
  infrastructure/
    graphql/          Schema, resolvers and Yoga server (driving adapter)
    memory/           Game catalog, rooms and the seeded storage used without a database
    postgres/         Players and scores on Neon
    reports/          Performance reports sent by a headset, kept as files (local server only)
    security/         bcrypt and JWT
    system/           Clock and room codes
tests/                Through the GraphQL API and the use cases
```

## Dependency rule

```text
infrastructure -> application -> domain
```

- `domain` depends on nothing but itself.
- `application` depends on `domain`, and reaches the outside world through the ports in `domain/ports`.
- `infrastructure` implements those ports, or calls use cases (GraphQL).
- Only `src/composition-root.ts` creates adapters and passes them to use cases.
- `domain` and `application` don't import npm packages or Node modules.

`npm run lint` enforces these rules (`eslint.config.mjs`).

## Conventions

- One thing per file: types in `*.types.ts`, constants that others use in `*.constants.ts`, errors in `*.errors.ts`,
  and functions apart from classes. A port keeps its own types. `npm run lint` checks it.
- A broken business rule throws a `DomainError`, whose message reaches the player. Yoga hides any other error.
- Room changes are pure functions in `domain/room/room.ts`. `RoomRepository.update` applies them in one atomic step.
- Rooms live in memory, so each server process has its own. Moving them to a shared store means writing another
  `RoomRepository` and changing one line in the composition root.
