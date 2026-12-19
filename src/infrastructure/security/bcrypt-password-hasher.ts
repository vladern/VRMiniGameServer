import bcrypt from 'bcryptjs';
import type { PasswordHasher } from '../../domain/ports/password-hasher.port.js';

/** bcrypt work factor for new hashes; older hashes carry their own cost and still verify. */
export const BCRYPT_COST = 12;

export class BcryptPasswordHasher implements PasswordHasher {
  hash(password: string): Promise<string> {
    return bcrypt.hash(password, BCRYPT_COST);
  }

  matches(password: string, hash: string): Promise<boolean> {
    return bcrypt.compare(password, hash);
  }
}
