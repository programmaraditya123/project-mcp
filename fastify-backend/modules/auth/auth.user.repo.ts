import type { NeonDbClient } from "../../plugins/neondb.js";
import type { AuthMethod, AuthUser, SupportedPhoneCountry } from "./auth.types.js";

interface DbUserRow {
  id: string;
  username: string;
  email: string | null;
  display_name: string | null;
  avatar_url: string | null;
  phone_number: string | null;
  phone_country_code: SupportedPhoneCountry | null;
  phone_verified_at: string | Date | null;
  voice_enabled: boolean;
  voice_profile_id: string | null;
  primary_auth_method: AuthMethod;
  created_at: string | Date;
  updated_at: string | Date;
}

const USER_COLUMNS = `id, username, email, display_name, avatar_url, phone_number,
  phone_country_code, phone_verified_at, voice_enabled, voice_profile_id,
  primary_auth_method, created_at, updated_at`;

const toIso = (value: string | Date | null): string | null =>
  value === null ? null : value instanceof Date ? value.toISOString() : value;

function mapUser(row: DbUserRow): AuthUser {
  return {
    id: row.id,
    username: row.username,
    email: row.email,
    displayName: row.display_name,
    avatarUrl: row.avatar_url,
    phoneNumber: row.phone_number,
    phoneCountryCode: row.phone_country_code,
    phoneVerifiedAt: toIso(row.phone_verified_at),
    voiceEnabled: Boolean(row.voice_enabled),
    voiceProfileId: row.voice_profile_id,
    primaryAuthMethod: row.primary_auth_method,
    createdAt: toIso(row.created_at) ?? new Date().toISOString(),
    updatedAt: toIso(row.updated_at) ?? new Date().toISOString(),
  };
}

export function createUserRepository(neondb: NeonDbClient) {
  return {
    async findById(id: string): Promise<AuthUser | null> {
      const rows = await neondb.query<DbUserRow>(`SELECT ${USER_COLUMNS} FROM public.users WHERE id = $1 LIMIT 1`, [id]);
      return rows[0] ? mapUser(rows[0]) : null;
    },
    async findByGoogleSub(sub: string): Promise<AuthUser | null> {
      const rows = await neondb.query<DbUserRow>(`SELECT ${USER_COLUMNS} FROM public.users WHERE google_sub = $1 LIMIT 1`, [sub]);
      return rows[0] ? mapUser(rows[0]) : null;
    },
    async findByPhone(phone: string): Promise<AuthUser | null> {
      const rows = await neondb.query<DbUserRow>(`SELECT ${USER_COLUMNS} FROM public.users WHERE phone_number = $1 LIMIT 1`, [phone]);
      return rows[0] ? mapUser(rows[0]) : null;
    },
    async usernameExists(username: string): Promise<boolean> {
      const rows = await neondb.query<{ exists: number }>("SELECT 1 AS exists FROM public.users WHERE LOWER(username) = LOWER($1) LIMIT 1", [username]);
      return rows.length > 0;
    },
    async createGoogleUser(input: { username: string; email: string; googleSub: string; displayName: string | null; avatarUrl: string | null }): Promise<AuthUser> {
      const rows = await neondb.query<DbUserRow>(
        `INSERT INTO public.users (username, email, google_sub, display_name, avatar_url, primary_auth_method)
         VALUES ($1, $2, $3, $4, $5, 'google') RETURNING ${USER_COLUMNS}`,
        [input.username, input.email, input.googleSub, input.displayName, input.avatarUrl],
      );
      return mapUser(rows[0]);
    },
    async createPhoneUser(input: { username: string; phoneNumber: string; country: SupportedPhoneCountry }): Promise<AuthUser> {
      const rows = await neondb.query<DbUserRow>(
        `INSERT INTO public.users (username, phone_number, phone_country_code, phone_verified_at, primary_auth_method)
         VALUES ($1, $2, $3, NOW(), 'phone') RETURNING ${USER_COLUMNS}`,
        [input.username, input.phoneNumber, input.country],
      );
      return mapUser(rows[0]);
    },
  };
}
