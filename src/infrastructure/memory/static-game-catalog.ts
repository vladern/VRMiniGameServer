import type { Category, Game } from '../../domain/catalog/game.types.js';
import type { GameCatalog } from '../../domain/ports/game-catalog.port.js';

const CATEGORIES: Category[] = [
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
  {
    id: 'cat-cinema',
    name: 'WebXR Cinema',
    description: 'Your own videos in 3D, alone or with friends.',
  },
];

const GAMES: Game[] = [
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
    title: 'Volt Akimbo',
    description: '3D WebXR wave shooter—dual-wield blasters and dodge incoming drone fire.',
    category: 'WebXR Shooter',
    players: '1P Arcade · WebXR Dual Blasters',
    controls: 'Mouse Aim + Click · WASD dodge · Dual VR Triggers',
    accentColor: '#ff9f1c',
  },
  {
    id: 'pocket-ace',
    slug: 'pocket-ace',
    title: 'Pocket Ace',
    description: 'VR bullet dodger—your hand flies a pocket-sized ship through three sectors and their bosses.',
    category: 'WebXR Shooter',
    players: 'Solo',
    controls: 'Move your hand or the mouse to fly · Trigger, click or Space for the special attack',
    accentColor: '#9b5de5',
  },
  {
    id: 'volt-bow',
    slug: 'volt-bow',
    title: 'Volt Bow',
    description: 'WebXR archery defense—hold the gate of the ruins against waves of machines.',
    category: 'WebXR Shooter',
    players: '1P · 2P Online Co-op',
    controls: 'Two VR controllers · Mouse: hold, aim and let go',
    accentColor: '#ffb43a',
  },
  {
    id: 'relieve',
    slug: 'relieve',
    title: 'Volt Cinema',
    description: 'A cinema for your headset that turns your 2D videos into 3D, alone or with friends.',
    category: 'WebXR Cinema',
    players: '1-4 Together',
    controls: 'Trigger or pinch: show the controls · Stick: jump 10 seconds',
    accentColor: '#9b5de5',
  },
];

/** Score boards of a second mode of a game: they take scores but are not a game of the list. */
const EXTRA_BOARDS: Game[] = GAMES.filter(({ id }) => id === 'pocket-ace').map((game) => ({
  ...game,
  id: 'pocket-ace-arcade',
  slug: 'pocket-ace-arcade',
  title: 'Pocket Ace Arcade',
}));

export class StaticGameCatalog implements GameCatalog {
  async listGames(): Promise<Game[]> {
    return [...GAMES];
  }

  async listCategories(): Promise<Category[]> {
    return [...CATEGORIES];
  }

  async findGame(idOrSlug: string): Promise<Game | undefined> {
    return [...GAMES, ...EXTRA_BOARDS].find((game) => game.id === idOrSlug || game.slug === idOrSlug);
  }
}
