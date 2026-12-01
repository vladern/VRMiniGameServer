import bcrypt from 'bcryptjs';
import crypto from 'node:crypto';
import type { Category, Game, MatchRoom, ScoreEntry, User } from '../domain/models.js';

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
  ];

  private readonly games: Game[] = [
    {
      id: 'neon-tetris',
      slug: 'neon-tetris',
      title: 'Neon Tetris',
      description:
        'Classic 10x20 tetromino stacker with 7-bag randomization, ghost piece preview, wall kicks, hard drop, and live global leaderboard.',
      category: 'Puzzle & Spatial',
      players: '1P · Leaderboard',
      controls: 'Arrow keys / WASD to move & rotate, Space to hard drop',
      accentColor: '#00f5d4',
    },
    {
      id: 'cyber-pong',
      slug: 'cyber-pong',
      title: 'Cyber Pong',
      description:
        'High-speed neon paddle duel supporting 1P vs Adaptive AI and 2P Local Multiplayer with angle physics and rally combos.',
      category: 'Arcade Multiplayer',
      players: '1P vs AI · 2P Local',
      controls: 'P1: W/S · P2: Up/Down arrows · Space to pause',
      accentColor: '#ff2e97',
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
      { id: 'sc-5', gameId: 'cyber-pong', playerName: 'ArcadeBot', score: 5, level: 2, createdAt: now }
    );

    this.rooms.push({
      id: 'ROOM-VR01',
      gameId: 'cyber-pong',
      hostName: 'VladPlayer',
      guestName: null,
      status: 'WAITING',
      hostScore: 0,
      guestScore: 0,
      createdAt: now,
    });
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
    return this.users.find((u) => u.email.toLowerCase() === normalized);
  }

  createUser(username: string, email: string, passwordHash: string): User {
    const user: User = {
      id: `user-${crypto.randomUUID().slice(0, 8)}`,
      username: username.trim(),
      email: email.trim().toLowerCase(),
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

  listRooms(gameId?: string): MatchRoom[] {
    const filtered = gameId ? this.rooms.filter((r) => r.gameId === gameId) : this.rooms;
    return [...filtered].reverse();
  }

  createRoom(gameId: string, hostName: string): MatchRoom {
    const room: MatchRoom = {
      id: `ROOM-${crypto.randomBytes(2).toString('hex').toUpperCase()}`,
      gameId,
      hostName: hostName.trim().slice(0, 32) || 'Host',
      guestName: null,
      status: 'WAITING',
      hostScore: 0,
      guestScore: 0,
      createdAt: new Date().toISOString(),
    };
    this.rooms.push(room);
    return room;
  }

  joinRoom(roomId: string, guestName: string): MatchRoom {
    const room = this.rooms.find((r) => r.id === roomId);
    if (!room) {
      throw new Error(`Room not found: ${roomId}`);
    }
    if (room.status === 'FINISHED') {
      throw new Error(`Room ${roomId} is already finished`);
    }
    room.guestName = guestName.trim().slice(0, 32) || 'Guest';
    room.status = 'PLAYING';
    return room;
  }

  updateRoomScore(roomId: string, playerName: string, score: number): MatchRoom {
    const room = this.rooms.find((r) => r.id === roomId);
    if (!room) {
      throw new Error(`Room not found: ${roomId}`);
    }
    const cleanScore = Math.max(0, Math.floor(score));
    if (playerName.trim().toLowerCase() === room.hostName.toLowerCase()) {
      room.hostScore = cleanScore;
    } else {
      room.guestScore = cleanScore;
    }
    return room;
  }
}

export const defaultStore = new InMemoryStore();
