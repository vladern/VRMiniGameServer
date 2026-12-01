import { describe, expect, it } from 'vitest';
import { InMemoryStore } from '../src/infrastructure/store.js';
import { buildYogaServer } from '../src/graphql/yoga.js';

async function runGraphQL(yoga: ReturnType<typeof buildYogaServer>, query: string, variables?: Record<string, unknown>) {
  const response = await yoga.fetch('http://localhost:3333/graphql', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ query, variables }),
  });
  return response.json() as Promise<{ data?: Record<string, unknown>; errors?: Array<{ message: string }> }>;
}

describe('VR MiniGames GraphQL Server', () => {
  it('returns health status and seeded games catalog', async () => {
    const yoga = buildYogaServer(new InMemoryStore());
    const result = await runGraphQL(
      yoga,
      `query {
        health { status version storageMode }
        games { id title players }
      }`
    );

    expect(result.errors).toBeUndefined();
    expect(result.data?.health).toMatchObject({ status: 'ok', version: '2.0.0' });
    const games = result.data?.games as Array<{ id: string; title: string }>;
    expect(games.map((g) => g.id)).toEqual(['neon-tetris', 'cyber-pong']);
  });

  it('registers a new player and logs them in with JWT', async () => {
    const yoga = buildYogaServer(new InMemoryStore());
    const reg = await runGraphQL(
      yoga,
      `mutation($input: RegisterInput!) {
        register(input: $input) { token user { username email } }
      }`,
      { input: { username: 'PlayerTwo', email: 'p2@vrmg.dev', password: 'secret123' } }
    );

    expect(reg.errors).toBeUndefined();
    const regPayload = reg.data?.register as { token: string; user: { username: string; email: string } };
    expect(regPayload.token.length).toBeGreaterThan(20);
    expect(regPayload.user.username).toBe('PlayerTwo');

    const login = await runGraphQL(
      yoga,
      `mutation($input: LoginInput!) {
        login(input: $input) { token user { username } }
      }`,
      { input: { email: 'p2@vrmg.dev', password: 'secret123' } }
    );
    expect(login.errors).toBeUndefined();
    expect((login.data?.login as { user: { username: string } }).user.username).toBe('PlayerTwo');
  });

  it('submits a score and ranks it on the game leaderboard', async () => {
    const yoga = buildYogaServer(new InMemoryStore());
    const submit = await runGraphQL(
      yoga,
      `mutation($input: SubmitScoreInput!) {
        submitScore(input: $input) { id playerName score level }
      }`,
      { input: { gameId: 'neon-tetris', playerName: 'GrandMaster', score: 9999, level: 8 } }
    );

    expect(submit.errors).toBeUndefined();

    const board = await runGraphQL(
      yoga,
      `query { leaderboard(gameId: "neon-tetris", limit: 3) { playerName score level } }`
    );
    const entries = board.data?.leaderboard as Array<{ playerName: string; score: number }>;
    expect(entries[0]).toMatchObject({ playerName: 'GrandMaster', score: 9999 });
  });

  it('creates, joins, and updates a multiplayer match room', async () => {
    const yoga = buildYogaServer(new InMemoryStore());
    const created = await runGraphQL(
      yoga,
      `mutation { createRoom(gameId: "cyber-pong", hostName: "Alice") { id status hostName } }`
    );
    const room = created.data?.createRoom as { id: string; status: string };
    expect(room.status).toBe('WAITING');

    const joined = await runGraphQL(
      yoga,
      `mutation($roomId: ID!) { joinRoom(roomId: $roomId, guestName: "Bob") { id status guestName } }`,
      { roomId: room.id }
    );
    expect(joined.data?.joinRoom).toMatchObject({ status: 'PLAYING', guestName: 'Bob' });

    const updated = await runGraphQL(
      yoga,
      `mutation($roomId: ID!) { updateRoomScore(roomId: $roomId, playerName: "Alice", score: 5) { hostScore guestScore } }`,
      { roomId: room.id }
    );
    expect(updated.data?.updateRoomScore).toMatchObject({ hostScore: 5, guestScore: 0 });
  });
});
