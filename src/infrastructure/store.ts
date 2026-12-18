import bcrypt from 'bcryptjs';
import crypto from 'node:crypto';
import type { Category, Game, MatchRoom, ScoreEntry, User } from '../domain/models.js';

/** A host waiting longer than this has most likely left without closing the room. */
export const WAITING_ROOM_TTL_MS = 10 * 60 * 1000;
/** Matches sync their state while they run, so a silent one is over. */
export const MATCH_ROOM_TTL_MS = 30 * 60 * 1000;

export function isRoomStale(
  room: Pick<MatchRoom, 'status' | 'createdAt'> & { updatedAt?: string },
  nowMs: number
): boolean {
  const ttl = room.status === 'WAITING' ? WAITING_ROOM_TTL_MS : MATCH_ROOM_TTL_MS;
  return nowMs - Date.parse(room.updatedAt || room.createdAt) > ttl;
}

export class InMemoryStore {
  private readonly categories: Category[] = [
    {
      id: 'cat-puzzle',
      name: 'Puzzle & Spatial',
      description: 'Fast-paced spatial block puzzles and pattern matching.',
    },
    {
      id: 'cat-arcade',
      name: 'Arcade Multiplayer',
      description: 'Head-to-head reflex duels for 1P vs AI or 2P local/room matches.',
    },
    {
      id: 'cat-shooter',
      name: 'WebXR Shooter',
      description: 'Fast-paced 3D wave shooters built for VR blasters and desktop aim.',
    },
  ];

  private readonly games: Game[] = [
    {
      id: 'neon-tetris',
      slug: 'neon-tetris',
      title: 'Cyber Blocks',
      description: '3D VR and 2D classic block stacker with live 1v1 multiplayer.',
      category: 'Puzzle & Spatial',
      players: '1P · 2P Online VS',
      controls: 'Arrows / WASD · Space hard drop · VR & mobile D-Pad',
      accentColor: '#00f5d4',
    },
    {
      id: 'cyber-pong',
      slug: 'cyber-pong',
      title: 'Cyber Volley',
      description: 'Fast 3D VR and 2D neon paddle duel against AI or online rivals.',
      category: 'Arcade Multiplayer',
      players: '1P vs AI · 2P Local & Online',
      controls: 'Mouse / VR Laser / WASD · Arrows (P2) · Mobile D-Pad',
      accentColor: '#ff2e97',
    },
    {
      id: 'a-blast',
      slug: 'a-blast',
      title: 'A-Blast',
      description: '3D WebXR wave shooter—dual-wield blasters and dodge incoming drone fire.',
      category: 'WebXR Shooter',
      players: '1P Arcade · WebXR Dual Blasters',
      controls: 'Mouse Aim + Click · WASD dodge · Dual VR Triggers',
      accentColor: '#ff9f1c',
    },
  ];

  private readonly users: User[] = [];
  private readonly scores: ScoreEntry[] = [];
  private readonly rooms: MatchRoom[] = [];
  private readonly startedAt = Date.now();

  constructor() {
    this.seed();
  }

  private seed(): void {
    const demoPasswordHash = bcrypt.hashSync('demo1234', 8);
    this.users.push({
      id: 'user-demo-1',
      username: 'VladPlayer',
      email: 'demo@vrmg.dev',
      passwordHash: demoPasswordHash,
      createdAt: new Date().toISOString(),
    });

    const now = new Date().toISOString();
    this.scores.push(
      { id: 'sc-1', gameId: 'neon-tetris', playerName: 'VladPlayer', score: 4200, level: 5, createdAt: now },
      { id: 'sc-2', gameId: 'neon-tetris', playerName: 'NeoArchitect', score: 2850, level: 4, createdAt: now },
      { id: 'sc-3', gameId: 'neon-tetris', playerName: 'CyberDev', score: 1600, level: 2, createdAt: now },
      { id: 'sc-4', gameId: 'cyber-pong', playerName: 'VladPlayer', score: 7, level: 3, createdAt: now },
      { id: 'sc-5', gameId: 'cyber-pong', playerName: 'ArcadeBot', score: 5, level: 2, createdAt: now },
      { id: 'sc-6', gameId: 'a-blast', playerName: 'VladPlayer', score: 3400, level: 4, createdAt: now }
    );
  }

  getUptimeSeconds(): number {
    return Math.floor((Date.now() - this.startedAt) / 1000);
  }

  listCategories(): Category[] {
    return [...this.categories];
  }

  listGames(): Game[] {
    return [...this.games];
  }

  getGameById(id: string): Game | undefined {
    return this.games.find((g) => g.id === id || g.slug === id);
  }

  findUserByEmail(email: string): User | undefined {
    const normalized = email.trim().toLowerCase();
    return this.users.find((u) => (u.email ?? '').toLowerCase() === normalized);
  }

  findUserByUsername(username: string): User | undefined {
    const normalized = username.trim().toLowerCase();
    return this.users.find((u) => u.username.toLowerCase() === normalized);
  }

  createUser(username: string, passwordHash: string, email?: string): User {
    const user: User = {
      id: `user-${crypto.randomUUID().slice(0, 8)}`,
      username: username.trim(),
      email: email?.trim().toLowerCase() || undefined,
      passwordHash,
      createdAt: new Date().toISOString(),
    };
    this.users.push(user);
    return user;
  }

  getLeaderboard(gameId: string, limit = 10): ScoreEntry[] {
    return this.scores
      .filter((s) => s.gameId === gameId)
      .sort((a, b) => b.score - a.score || b.level - a.level)
      .slice(0, Math.max(1, Math.min(limit, 50)));
  }

  addScore(input: { gameId: string; playerName: string; score: number; level?: number }): ScoreEntry {
    const entry: ScoreEntry = {
      id: `sc-${crypto.randomUUID().slice(0, 8)}`,
      gameId: input.gameId,
      playerName: input.playerName.trim().slice(0, 32) || 'Guest',
      score: Math.max(0, Math.floor(input.score)),
      level: Math.max(1, Math.floor(input.level ?? 1)),
      createdAt: new Date().toISOString(),
    };
    this.scores.push(entry);
    return entry;
  }

  private pruneStaleRooms(): void {
    const now = Date.now();
    for (let i = this.rooms.length - 1; i >= 0; i--) {
      if (isRoomStale(this.rooms[i], now)) this.rooms.splice(i, 1);
    }
  }

  listRooms(gameId?: string): MatchRoom[] {
    this.pruneStaleRooms();
    const filtered = gameId ? this.rooms.filter((r) => r.gameId === gameId) : this.rooms;
    return [...filtered].reverse();
  }

  private normalizeRoomId(roomId: string): string {
    const clean = roomId.trim().toUpperCase();
    return clean && !clean.includes('-') ? `ROOM-${clean}` : clean;
  }

  getRoom(roomId: string): MatchRoom | undefined {
    this.pruneStaleRooms();
    const clean = roomId.trim().toUpperCase();
    const withPrefix = this.normalizeRoomId(roomId);
    return this.rooms.find(
      (r) => r.id.toUpperCase() === clean || r.id.toUpperCase() === withPrefix
    );
  }

  createRoom(gameId: string, hostName: string): MatchRoom {
    this.pruneStaleRooms();
    const now = new Date().toISOString();
    const room: MatchRoom = {
      id: `ROOM-${crypto.randomBytes(2).toString('hex').toUpperCase()}`,
      gameId,
      hostName: hostName.trim().slice(0, 32) || 'Host',
      guestName: null,
      status: 'WAITING',
      hostScore: 0,
      guestScore: 0,
      hostState: null,
      guestState: null,
      hostSignal: null,
      guestSignal: null,
      createdAt: now,
      updatedAt: now,
    };
    this.rooms.push(room);
    return room;
  }

  joinRoom(roomId: string, guestName: string): MatchRoom {
    const room = this.getRoom(roomId);
    if (!room) {
      throw new Error(`Room not found: ${roomId}`);
    }
    if (room.status === 'FINISHED') {
      throw new Error(`Room ${room.id} is already finished`);
    }
    const rawGuest = guestName.trim().slice(0, 32) || 'Guest';
    const cleanGuest =
      rawGuest.toLowerCase() === room.hostName.toLowerCase() ? `${rawGuest} (P2)` : rawGuest;
    if (room.guestName && room.guestName.toLowerCase() !== cleanGuest.toLowerCase()) {
      throw new Error(`Room ${room.id} is already full`);
    }
    room.guestName = cleanGuest;
    room.status = 'PLAYING';
    room.updatedAt = new Date().toISOString();
    return room;
  }

  updateRoomScore(roomId: string, playerName: string, score: number): MatchRoom {
    const room = this.getRoom(roomId);
    if (!room) {
      throw new Error(`Room not found: ${roomId}`);
    }
    const cleanScore = Math.max(0, Math.floor(score));
    if (playerName.trim().toLowerCase() === room.hostName.toLowerCase()) {
      room.hostScore = cleanScore;
    } else {
      room.guestScore = cleanScore;
    }
    room.updatedAt = new Date().toISOString();
    return room;
  }

  syncRoomState(
    roomId: string,
    role: 'host' | 'guest',
    stateJson: string,
    score?: number,
    status?: 'WAITING' | 'PLAYING' | 'FINISHED'
  ): MatchRoom {
    const room = this.getRoom(roomId);
    if (!room) {
      throw new Error(`Room not found: ${roomId}`);
    }
    if (role === 'host') {
      room.hostState = stateJson;
      if (typeof score === 'number' && Number.isFinite(score)) {
        room.hostScore = Math.max(0, Math.floor(score));
      }
    } else {
      room.guestState = stateJson;
      if (typeof score === 'number' && Number.isFinite(score)) {
        room.guestScore = Math.max(0, Math.floor(score));
      }
    }
    if (status) {
      room.status = status;
    }
    room.updatedAt = new Date().toISOString();
    return room;
  }

  postRoomSignal(roomId: string, role: 'host' | 'guest', signalJson: string): MatchRoom {
    const room = this.getRoom(roomId);
    if (!room) {
      throw new Error(`Room not found: ${roomId}`);
    }
    if (role === 'host') {
      room.hostSignal = signalJson;
    } else {
      room.guestSignal = signalJson;
    }
    room.updatedAt = new Date().toISOString();
    return room;
  }

  closeRoom(roomId: string): boolean {
    const clean = roomId.trim().toUpperCase();
    const withPrefix = this.normalizeRoomId(roomId);
    const idx = this.rooms.findIndex(
      (r) => r.id.toUpperCase() === clean || r.id.toUpperCase() === withPrefix
    );
    if (idx === -1) return false;
    this.rooms.splice(idx, 1);
    return true;
  }
}

export const defaultStore = new InMemoryStore();
