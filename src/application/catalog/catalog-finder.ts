import type { Category, Game } from '../../domain/catalog/game.types.js';
import type { GameCatalog } from '../../domain/ports/game-catalog.port.js';

export class CatalogFinder {
  constructor(private readonly catalog: GameCatalog) {}

  games(): Promise<Game[]> {
    return this.catalog.listGames();
  }

  categories(): Promise<Category[]> {
    return this.catalog.listCategories();
  }
}
