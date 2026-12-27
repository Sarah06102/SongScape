// Saves plays and summarises when the user listens
import { pool } from '../config/db';

export type Play = {
    playedAt: string;
    trackId: string;
    name: string;
    artist: string;
    image: string | null;
    durationMs: number;
};

// Saves plays, skipping any already saved
export const savePlays = async (userId: number, plays: Play[]) => {
    if (plays.length === 0) return 0;

    const { rowCount } = await pool.query(
        `insert into plays (user_id, played_at, track_id, name, artist, image, duration_ms)
         select $1, * from unnest($2::timestamptz[], $3::text[], $4::text[], $5::text[], $6::text[], $7::int[])
         on conflict (user_id, played_at) do nothing`,
        [
            userId,
            plays.map(play => play.playedAt),
            plays.map(play => play.trackId),
            plays.map(play => play.name),
            plays.map(play => play.artist),
            plays.map(play => play.image),
            plays.map(play => play.durationMs),
        ],
    );
    return rowCount ?? 0;
};

// Plays per weekday and hour over the last 4 weeks, in the user's time zone (weekday 1 = Monday)
export const getHeatmap = async (userId: number, timeZone: string) => {
    const { rows } = await pool.query<{ weekday: number; hour: number; plays: number }>(
        `select extract(isodow from played_at at time zone $2)::int as weekday,
                extract(hour from played_at at time zone $2)::int as hour,
                count(*)::int as plays
         from plays
         where user_id = $1 and played_at > now() - interval '28 days'
         group by 1, 2`,
        [userId, timeZone],
    );
    return rows;
};

// Minutes listened in the last 7 days and the 7 days before that
export const getWeeklyMinutes = async (userId: number) => {
    const { rows } = await pool.query<{ this_week: number; last_week: number }>(
        `select
             coalesce(sum(duration_ms) filter (where played_at > now() - interval '7 days'), 0) / 60000 as this_week,
             coalesce(sum(duration_ms) filter (where played_at <= now() - interval '7 days' and played_at > now() - interval '14 days'), 0) / 60000 as last_week
         from plays
         where user_id = $1`,
        [userId],
    );
    return { thisWeek: Math.round(Number(rows[0].this_week)), lastWeek: Math.round(Number(rows[0].last_week)) };
};

// Each day (in the user's time zone) that had at least one play, newest first, plus the date of the first saved play
export const getListeningDays = async (userId: number, timeZone: string) => {
    const { rows } = await pool.query<{ day: string }>(
        `select distinct to_char(played_at at time zone $2, 'YYYY-MM-DD') as day
         from plays
         where user_id = $1
         order by day desc`,
        [userId, timeZone],
    );
    const first = await pool.query<{ first: string | null; total: number }>(
        `select to_char(min(played_at) at time zone $2, 'YYYY-MM-DD') as first, count(*)::int as total
         from plays where user_id = $1`,
        [userId, timeZone],
    );
    return { days: rows.map(row => row.day), firstDay: first.rows[0].first, totalPlays: first.rows[0].total };
};
