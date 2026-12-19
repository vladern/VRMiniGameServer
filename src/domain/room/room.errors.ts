import { DomainError } from '../domain.error.js';

export class RoomNotFoundError extends DomainError {
  constructor(roomId: string) {
    super(`Room not found: ${roomId}`);
  }
}

export class RoomFinishedError extends DomainError {
  constructor(roomId: string) {
    super(`Room ${roomId} is already finished`);
  }
}

export class RoomFullError extends DomainError {
  constructor(roomId: string) {
    super(`Room ${roomId} is already full`);
  }
}

export class InvalidRoomRoleError extends DomainError {
  constructor() {
    super('Role must be "host" or "guest".');
  }
}
