import { DomainError } from '../domain.error.js';

export interface Game {
  id: string;
  slug: string;
  title: string;
  description: string;
  category: string;
  players: string;
  controls: string;
  accentColor: string;
}

export interface Category {
  id: string;
  name: string;
  description: string;
}

export class UnknownGameError extends DomainError {
  constructor(gameId: string) {
    super(`Unknown game: ${gameId}`);
  }
}
