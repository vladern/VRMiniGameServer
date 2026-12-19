import crypto from 'node:crypto';
import type { RoomCodeGenerator } from '../../domain/ports/room-code-generator.port.js';

/** Four hex digits, short enough to type in a headset. */
export const randomRoomCodes: RoomCodeGenerator = {
  next: () => `ROOM-${crypto.randomBytes(2).toString('hex').toUpperCase()}`,
};
