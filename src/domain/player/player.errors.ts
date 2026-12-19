import { DomainError } from '../domain.error.js';

export class UsernameTakenError extends DomainError {
  constructor() {
    super('Username already exists.');
  }
}

export class MissingCredentialsError extends DomainError {
  constructor() {
    super('Username and password are required.');
  }
}

/** Says the same for an unknown name and a wrong password, so names can't be probed. */
export class InvalidCredentialsError extends DomainError {
  constructor() {
    super('Invalid username or password.');
  }
}
