/** As sent by a client, so the role and the status still need checking. */
export interface RoomState {
  role: string;
  stateJson: string;
  score?: number | null;
  status?: string | null;
}
