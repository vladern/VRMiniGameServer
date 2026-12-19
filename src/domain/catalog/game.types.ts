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
