export interface UserRecord extends Record<string, unknown> {
  id: string;
  google_sub: string;
  email: string;
  username: string | null;
  display_name: string;
  avatar_url: string | null;
  created_at: string;
  updated_at: string;
}

export interface PublicUser {
  id: string;
  email: string;
  username: string | null;
  displayName: string;
  avatarUrl: string | null;
  createdAt: string;
}

export interface GoogleTokenClaims {
  sub: string;
  email: string;
  emailVerified: boolean;
  name: string;
  picture: string | null;
}

export interface AuthJwtPayload {
  sub: string;
  email: string;
  username: string | null;
}

export interface AuthSessionResult {
  user: PublicUser;
  accessToken: string;
  refreshToken: string;
  needsUsername: boolean;
}

export interface UsernameCheckResult {
  username: string;
  available: boolean;
  source: "bloom" | "db" | "invalid";
}

/** Map a Neon PostgreSQL user row to a safe public API representation. */
export function toPublicUser(row: UserRecord): PublicUser {
  return {
    id: row.id,
    email: row.email,
    username: row.username,
    displayName: row.display_name,
    avatarUrl: row.avatar_url,
    createdAt: row.created_at,
  };
}
