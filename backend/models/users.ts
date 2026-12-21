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
