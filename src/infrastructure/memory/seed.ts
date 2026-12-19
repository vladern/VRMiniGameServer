import bcrypt from 'bcryptjs';
import type { User } from '../../domain/player/player.types.js';
import type { ScoreEntry } from '../../domain/score/score.types.js';

/** Demo account, only used without a database. */
export function seedUsers(): User[] {
  return [
    {
      id: 'user-demo-1',
      username: 'VladPlayer',
      email: 'demo@vrmg.dev',
      passwordHash: bcrypt.hashSync('demo1234', 8),
      createdAt: new Date().toISOString(),
    },
  ];
}

export function seedScores(): ScoreEntry[] {
  const now = new Date().toISOString();
  return [
    { id: 'sc-1', gameId: 'neon-tetris', playerName: 'VladPlayer', score: 4200, level: 5, createdAt: now },
    { id: 'sc-2', gameId: 'neon-tetris', playerName: 'NeoArchitect', score: 2850, level: 4, createdAt: now },
    { id: 'sc-3', gameId: 'neon-tetris', playerName: 'CyberDev', score: 1600, level: 2, createdAt: now },
    { id: 'sc-4', gameId: 'cyber-pong', playerName: 'VladPlayer', score: 7, level: 3, createdAt: now },
    { id: 'sc-5', gameId: 'cyber-pong', playerName: 'ArcadeBot', score: 5, level: 2, createdAt: now },
    { id: 'sc-6', gameId: 'a-blast', playerName: 'VladPlayer', score: 3400, level: 4, createdAt: now }
  ];
}
