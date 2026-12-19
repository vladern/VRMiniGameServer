import type { ScoreRepository } from '../domain/ports/score-repository.port.js';
import type { UserRepository } from '../domain/ports/user-repository.port.js';

/** Where players and their scores live. They come together because scores reference users. */
export interface PlayerStorage {
  /** Reported by the health query. */
  readonly mode: string;
  readonly users: UserRepository;
  readonly scores: ScoreRepository;
}
