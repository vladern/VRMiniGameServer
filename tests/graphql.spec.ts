import { describe, expect, it } from 'vitest';
import { InMemoryStore } from '../src/infrastructure/store.js';
import { buildYogaServer } from '../src/graphql/yoga.js';
import { InMemoryPlayerRepository } from '../src/infrastructure/player-repository.js';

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
    expect(games.map((g) => g.id)).toEqual(['neon-tetris', 'cyber-pong', 'a-blast']);
  });

  it('registers a new player with simple username/password, rejects duplicate usernames, and logs in', async () => {
    const yoga = buildYogaServer(new InMemoryStore());
    const reg = await runGraphQL(
      yoga,
      `mutation($input: RegisterInput!) {
        register(input: $input) { token user { username email } }
      }`,
      { input: { username: 'PlayerTwo', password: '12' } }
    );

    expect(reg.errors).toBeUndefined();
    const regPayload = reg.data?.register as { token: string; user: { username: string; email: string | null } };
    expect(regPayload.token.length).toBeGreaterThan(20);
    expect(regPayload.user.username).toBe('PlayerTwo');

    const dup = await runGraphQL(
      yoga,
      `mutation($input: RegisterInput!) {
        register(input: $input) { token user { username } }
      }`,
      { input: { username: 'playertwo', password: 'abc' } }
    );
    expect(dup.errors?.[0]?.message).toBe('Username already exists.');

    const badLogin = await runGraphQL(
      yoga,
      `mutation($input: LoginInput!) {
        login(input: $input) { token user { username } }
      }`,
      { input: { username: 'PlayerTwo', password: 'wrong' } }
    );
    expect(badLogin.errors?.[0]?.message).toBe('Invalid username or password.');

    const login = await runGraphQL(
      yoga,
      `mutation($input: LoginInput!) {
        login(input: $input) { token user { username } }
      }`,
      { input: { username: 'PlayerTwo', password: '12' } }
    );
    expect(login.errors).toBeUndefined();
    expect((login.data?.login as { user: { username: string } }).user.username).toBe('PlayerTwo');
  });

  it('hashes new passwords with bcrypt cost 12 and still verifies older cost-8 hashes', async () => {
    const store = new InMemoryStore();
    const yoga = buildYogaServer(store, new InMemoryPlayerRepository(store));
    const login = (username: string, password: string) =>
      runGraphQL(yoga, `mutation($input: LoginInput!) { login(input: $input) { user { username } } }`, {
        input: { username, password },
      });

    await runGraphQL(yoga, `mutation($input: RegisterInput!) { register(input: $input) { token } }`, {
      input: { username: 'StrongHash', password: 'secret' },
    });
    expect(store.findUserByUsername('StrongHash')?.passwordHash).toMatch(/^\$2[aby]\$12\$/);
    expect((await login('StrongHash', 'secret')).data?.login).toEqual({ user: { username: 'StrongHash' } });
    expect((await login('StrongHash', 'wrong')).errors?.[0].message).toBe('Invalid username or password.');

    // The seeded demo user keeps a cost-8 hash.
    expect(store.findUserByUsername('VladPlayer')?.passwordHash).toMatch(/^\$2[aby]\$08\$/);
    expect((await login('VladPlayer', 'demo1234')).errors).toBeUndefined();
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

  it('creates, joins, syncs state/signals, queries, and closes a multiplayer match room', async () => {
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

    const synced = await runGraphQL(
      yoga,
      `mutation($roomId: ID!) {
        syncRoomState(roomId: $roomId, role: "guest", stateJson: "{\\"paddleX\\":0.4}", score: 3) {
          guestState guestScore
        }
      }`,
      { roomId: room.id }
    );
    expect(synced.data?.syncRoomState).toMatchObject({ guestState: '{"paddleX":0.4}', guestScore: 3 });

    const signaled = await runGraphQL(
      yoga,
      `mutation($roomId: ID!) {
        postRoomSignal(roomId: $roomId, role: "host", signalJson: "{\\"sdp\\":\\"offer\\"}") {
          hostSignal
        }
      }`,
      { roomId: room.id }
    );
    expect(signaled.data?.postRoomSignal).toMatchObject({ hostSignal: '{"sdp":"offer"}' });

    const fetched = await runGraphQL(
      yoga,
      `query($roomId: ID!) { room(roomId: $roomId) { id hostName guestName hostSignal guestState } }`,
      { roomId: room.id }
    );
    expect(fetched.data?.room).toMatchObject({
      id: room.id,
      hostName: 'Alice',
      guestName: 'Bob',
      hostSignal: '{"sdp":"offer"}',
      guestState: '{"paddleX":0.4}',
    });

    const closed = await runGraphQL(
      yoga,
      `mutation($roomId: ID!) { closeRoom(roomId: $roomId) }`,
      { roomId: room.id }
    );
    expect(closed.data?.closeRoom).toBe(true);
  });

  it('joins rooms using short codes without ROOM- prefix and handles matching host/guest names', async () => {
    const yoga = buildYogaServer(new InMemoryStore());
    const created = await runGraphQL(
      yoga,
      `mutation { createRoom(gameId: "neon-tetris", hostName: "GuestPlayer") { id } }`
    );
    const fullId = (created.data?.createRoom as { id: string }).id;
    const shortCode = fullId.replace(/^ROOM-/, '').toLowerCase();

    const joined = await runGraphQL(
      yoga,
      `mutation($roomId: ID!) { joinRoom(roomId: $roomId, guestName: "GuestPlayer") { id status guestName } }`,
      { roomId: shortCode }
    );
    expect(joined.errors).toBeUndefined();
    expect(joined.data?.joinRoom).toMatchObject({
      id: fullId,
      status: 'PLAYING',
      guestName: 'GuestPlayer (P2)',
    });
  });
});
