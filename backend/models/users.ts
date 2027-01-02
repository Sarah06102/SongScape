// Find/create a user by their Spotify account ID
import { pool } from '../config/db';

// Adds the user on their first visit (or updates their name) and returns their SongScape ID
export const upsertUser = async (spotifyId: string, displayName: string | null) => {
    const { rows } = await pool.query<{ id: number }>(
        `insert into users (spotify_id, display_name)
         values ($1, $2)
         on conflict (spotify_id) do update set display_name = excluded.display_name
         returning id`,
        [spotifyId, displayName],
    );
    return rows[0].id;
};

// Stores the user's refresh token (encrypted) so plays can sync while they're away
export const saveRefreshToken = async (userId: number, encryptedToken: string) => {
    await pool.query('update users set refresh_token_encrypted = $2 where id = $1', [userId, encryptedToken]);
};

// Lists users whose plays can be synced in the background
export const getUsersWithRefreshTokens = async () => {
    const { rows } = await pool.query<{ id: number; refresh_token_encrypted: string }>(
        'select id, refresh_token_encrypted from users where refresh_token_encrypted is not null',
    );
    return rows;
};

// Returns the user's match code, creating one the first time
export const getOrCreateMatchCode = async (userId: number, newCode: string) => {
    const { rows } = await pool.query<{ match_code: string }>(
        'update users set match_code = coalesce(match_code, $2) where id = $1 returning match_code',
        [userId, newCode],
    );
    return rows[0].match_code;
};

// Finds whose match code this is
export const findUserByMatchCode = async (code: string) => {
    const { rows } = await pool.query<{ id: number; display_name: string | null }>(
        'select id, display_name from users where match_code = $1',
        [code],
    );
    return rows[0] ?? null;
};

// The user's display name
export const getDisplayName = async (userId: number) => {
    const { rows } = await pool.query<{ display_name: string | null }>('select display_name from users where id = $1', [userId]);
    return rows[0]?.display_name ?? null;
};
