import type { PlayerStorage } from '../storage.types.js';
import { InMemoryScoreRepository } from './in-memory-score.repository.js';
import { InMemoryUserRepository } from './in-memory-user.repository.js';
import { seedScores, seedUsers } from './seed.js';

export function createInMemoryStorage(): PlayerStorage {
  return {
    mode: 'in-memory-seeded',
    users: new InMemoryUserRepository(seedUsers()),
    scores: new InMemoryScoreRepository(seedScores()),
  };
}
