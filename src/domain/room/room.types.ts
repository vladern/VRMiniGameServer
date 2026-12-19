export type RoomStatus = 'WAITING' | 'PLAYING' | 'FINISHED';

export type RoomRole = 'host' | 'guest';

export interface MatchRoom {
  id: string;
  gameId: string;
  hostName: string;
  guestName: string | null;
  status: RoomStatus;
  hostScore: number;
  guestScore: number;
  hostState: string | null;
  guestState: string | null;
  hostSignal: string | null;
  guestSignal: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface RoomSync {
  role: RoomRole;
  stateJson: string;
  score?: number | null;
  status?: RoomStatus;
}
