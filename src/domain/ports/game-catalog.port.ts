import type { Category, Game } from '../catalog/game.types.js';

export interface GameCatalog {
  listGames(): Promise<Game[]>;
  listCategories(): Promise<Category[]>;
  /** Accepts the id or the slug. */
  findGame(idOrSlug: string): Promise<Game | undefined>;
}
