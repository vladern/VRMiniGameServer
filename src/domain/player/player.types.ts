export interface User {
  id: string;
  username: string;
  email?: string;
  passwordHash: string;
  createdAt: string;
}

export interface PublicUser {
  id: string;
  username: string;
  email?: string | null;
}

/** Who a session token belongs to. */
export interface PlayerIdentity {
  id: string;
  username: string;
}

export interface PlayerSession {
  token: string;
  user: PublicUser;
}
