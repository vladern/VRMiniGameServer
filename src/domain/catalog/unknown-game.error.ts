import { DomainError } from '../domain.error.js';

export class UnknownGameError extends DomainError {
  constructor(gameId: string) {
    super(`Unknown game: ${gameId}`);
  }
}
