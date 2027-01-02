// Saves daily top-50 snapshots and reads them back to show how ranks change
import { pool } from '../config/db';
import type { TimeRange } from '../services/spotify';

export type SnapshotKind = 'tracks' | 'artists';

export type SnapshotItem = {
    spotifyId: string;
    name: string;
    artist: string | null;
    image: string | null;
};

// Saves today's ranking, replacing any snapshot already saved today for the same list
export const saveSnapshot = async (userId: number, kind: SnapshotKind, timeRange: TimeRange, items: SnapshotItem[]) => {
    const client = await pool.connect();
    try {
        await client.query('begin');

        const { rows } = await client.query<{ id: number }>(
            `insert into snapshots (user_id, kind, time_range)
             values ($1, $2, $3)
             on conflict (user_id, kind, time_range, taken_on) do update set taken_on = excluded.taken_on
             returning id`,
            [userId, kind, timeRange],
        );
        const snapshotId = rows[0].id;

        await client.query('delete from snapshot_items where snapshot_id = $1', [snapshotId]);

        // Inserts every item in one query by passing each column as an array
        await client.query(
            `insert into snapshot_items (snapshot_id, rank, spotify_id, name, artist, image)
             select $1, * from unnest($2::int[], $3::text[], $4::text[], $5::text[], $6::text[])`,
            [
                snapshotId,
                items.map((_, i) => i + 1),
                items.map(item => item.spotifyId),
                items.map(item => item.name),
                items.map(item => item.artist),
                items.map(item => item.image),
            ],
        );

        await client.query('commit');
    } catch (error) {
        await client.query('rollback');
        throw error;
    } finally {
        client.release();
    }
};

// Gets the most recent snapshot from before today, to compare today's ranks against
export const getPreviousSnapshot = async (userId: number, kind: SnapshotKind, timeRange: TimeRange) => {
    const { rows } = await pool.query<{ taken_on: string; rank: number; spotify_id: string; name: string; artist: string | null }>(
        `select to_char(s.taken_on, 'YYYY-MM-DD') as taken_on, i.rank, i.spotify_id, i.name, i.artist
         from snapshots s
         join snapshot_items i on i.snapshot_id = s.id
         where s.id = (
             select id from snapshots
             where user_id = $1 and kind = $2 and time_range = $3 and taken_on < current_date
             order by taken_on desc
             limit 1
         )`,
        [userId, kind, timeRange],
    );

    if (rows.length === 0) return null;

    return {
        takenOn: rows[0].taken_on,
        items: rows.map(row => ({ rank: row.rank, spotifyId: row.spotify_id, name: row.name, artist: row.artist })),
    };
};

// Gets your #1 track (4-week range) for each month, newest month first
export const getMonthlyNumberOnes = async (userId: number) => {
    const { rows } = await pool.query<{ month: string; spotify_id: string; name: string; artist: string | null; image: string | null }>(
        `select distinct on (date_trunc('month', s.taken_on))
             to_char(s.taken_on, 'YYYY-MM') as month, i.spotify_id, i.name, i.artist, i.image
         from snapshots s
         join snapshot_items i on i.snapshot_id = s.id and i.rank = 1
         where s.user_id = $1 and s.kind = 'tracks' and s.time_range = 'short_term'
         order by date_trunc('month', s.taken_on) desc, s.taken_on desc
         limit 12`,
        [userId],
    );
    return rows;
};

// Gets the newest snapshot for a list (today's included), or null if there isn't one
export const getLatestSnapshot = async (userId: number, kind: SnapshotKind, timeRange: TimeRange) => {
    const { rows } = await pool.query<{ taken_on: string; rank: number; spotify_id: string; name: string; artist: string | null; image: string | null }>(
        `select to_char(s.taken_on, 'YYYY-MM-DD') as taken_on, i.rank, i.spotify_id, i.name, i.artist, i.image
         from snapshots s
         join snapshot_items i on i.snapshot_id = s.id
         where s.id = (
             select id from snapshots
             where user_id = $1 and kind = $2 and time_range = $3
             order by taken_on desc
             limit 1
         )
         order by i.rank`,
        [userId, kind, timeRange],
    );
    if (rows.length === 0) return null;
    return {
        takenOn: rows[0].taken_on,
        items: rows.map(row => ({ rank: row.rank, spotifyId: row.spotify_id, name: row.name, artist: row.artist, image: row.image })),
    };
};

// An artist's rank on each saved day (null when they weren't in the top 50), oldest first
export const getArtistRankHistory = async (userId: number, artistId: string, timeRange: TimeRange) => {
    const { rows } = await pool.query<{ taken_on: string; rank: number | null }>(
        `select to_char(s.taken_on, 'YYYY-MM-DD') as taken_on, i.rank
         from snapshots s
         left join snapshot_items i on i.snapshot_id = s.id and i.spotify_id = $2
         where s.user_id = $1 and s.kind = 'artists' and s.time_range = $3
         order by s.taken_on
         limit 365`,
        [userId, artistId, timeRange],
    );
    return rows.map(row => ({ date: row.taken_on, rank: row.rank }));
};
