import type { Request, Response } from 'express';
import type {} from 'express-session';
import { getTopTracks, getTopArtists, getCurrentlyPlaying, getLastPlayed, createPlaylist, addPlaylistItems, SpotifyPermissionError, type TimeRange } from '../services/spotify';
import { getUserId } from '../services/currentUser';
import { syncPlays } from '../services/playSync';
import { getHeatmap, getListeningDays, getWeeklyMinutes } from '../models/plays';
import { getMonthlyNumberOnes, getPreviousSnapshot, saveSnapshot, type SnapshotItem, type SnapshotKind } from '../models/snapshots';

// Reads ?time_range= and returns it, or null if Spotify doesn't support it
const readTimeRange = (req: Request) => {
    const timeRange = req.query.time_range ?? 'short_term';
    return timeRange === 'short_term' || timeRange === 'medium_term' || timeRange === 'long_term'
        ? timeRange
        : null;
};

// Shape of a track as Spotify returns it
export type SpotifyTrack = {
    id: string;
    name: string;
    artists: { id?: string; name: string }[];
    album: { images: { url: string }[]; release_date?: string };
};

// How many tracks each group shows
const SHIFT_LIST_SIZE = 5;

// Matches the same song even when Spotify lists it under a different ID (single vs album)
export const songKey = (track: SpotifyTrack) =>
    `${track.name.toLowerCase()}|${track.artists[0]?.name.toLowerCase() ?? ''}`;

export const toTrack = (track: SpotifyTrack) => ({
    id: track.id,
    title: track.name,
    artist: track.artists.map(artist => artist.name).join(', '),
    cover: track.album.images[0]?.url ?? '',
});

// Shape of an artist as Spotify returns it
export type SpotifyArtist = {
    id: string;
    name: string;
    images: { url: string }[];
};

export const toArtist = (artist: SpotifyArtist) => ({
    id: artist.id,
    name: artist.name,
    image: artist.images[0]?.url ?? null,
});

// How many tracks and artists the dashboard lists show
const TOP_TRACKS_SHOWN = 5;
const TOP_ARTISTS_SHOWN = 4;

// Rank change since the last snapshot: positive moved up, negative moved down, 'new' wasn't in the top 50, null means nothing to compare yet
type Movement = number | 'new' | null;

// Saves today's top 50 and compares it with the last snapshot from an earlier day.
// If the database is down, the dashboard still works, just without rank changes.
const trackMovement = async (
    req: Request,
    kind: SnapshotKind,
    timeRange: TimeRange,
    items: SnapshotItem[],
    keyOf: (item: { name: string; artist: string | null }) => string,
) => {
    try {
        const userId = await getUserId(req);
        const previous = await getPreviousSnapshot(userId, kind, timeRange);
        await saveSnapshot(userId, kind, timeRange, items);

        if (!previous) {
            return { tracking: true, comparedTo: null, movementAt: (): Movement => null };
        }

        // Finds the old rank by Spotify ID first, then by name in case the ID changed
        const rankById = new Map(previous.items.map(item => [item.spotifyId, item.rank]));
        const rankByKey = new Map(previous.items.map(item => [keyOf(item), item.rank]));

        const movementAt = (index: number): Movement => {
            const item = items[index];
            const oldRank = rankById.get(item.spotifyId) ?? rankByKey.get(keyOf(item));
            return oldRank === undefined ? 'new' : oldRank - (index + 1);
        };

        return { tracking: true, comparedTo: previous.takenOn, movementAt };
    } catch (error) {
        console.error(`Saving ${kind} snapshot failed:`, error);
        return { tracking: false, comparedTo: null, movementAt: (): Movement => null };
    }
};

// Loads top tracks, saves today's snapshot, and adds each track's rank change
export const topTracks = async (req: Request, res: Response) => {
    const token = req.session.spotifyAccessToken!;
    const timeRange = readTimeRange(req);

    if (!timeRange) {
        res.status(400).json({ message: 'Invalid time range.' });
        return;
    }

    try {
        const { items } = await getTopTracks(token, timeRange, 50);
        const tracks = (items as SpotifyTrack[]).map(toTrack);

        const { tracking, comparedTo, movementAt } = await trackMovement(
            req,
            'tracks',
            timeRange,
            tracks.map(track => ({ spotifyId: track.id, name: track.title, artist: track.artist, image: track.cover })),
            item => `${item.name.toLowerCase()}|${item.artist?.toLowerCase() ?? ''}`,
        );

        res.json({
            items: tracks.slice(0, TOP_TRACKS_SHOWN).map((track, i) => ({ ...track, movement: movementAt(i) })),
            tracking,
            comparedTo,
        });
    } catch (error) {
        console.error('Top tracks failed:', error);
        res.status(502).json({ message: 'Could not load top tracks from Spotify.' });
    }
};

// Loads top artists, saves today's snapshot, and adds each artist's rank change
export const topArtists = async (req: Request, res: Response) => {
    const token = req.session.spotifyAccessToken!;
    const timeRange = readTimeRange(req);

    if (!timeRange) {
        res.status(400).json({ message: 'Invalid time range.' });
        return;
    }

    try {
        const { items } = await getTopArtists(token, timeRange, 50);
        const artists = (items as SpotifyArtist[]).map(toArtist);

        const { tracking, comparedTo, movementAt } = await trackMovement(
            req,
            'artists',
            timeRange,
            artists.map(artist => ({ spotifyId: artist.id, name: artist.name, artist: null, image: artist.image })),
            item => item.name.toLowerCase(),
        );

        res.json({
            items: artists.slice(0, TOP_ARTISTS_SHOWN).map((artist, i) => ({ ...artist, movement: movementAt(i) })),
            tracking,
            comparedTo,
        });
    } catch (error) {
        console.error('Top artists failed:', error);
        res.status(502).json({ message: 'Could not load top artists from Spotify.' });
    }
};

// Returns track currently playing on Spotify
export const currentlyPlaying = async (req: Request, res: Response) => {
    const token = req.session.spotifyAccessToken!;

    try {
        const playback = await getCurrentlyPlaying(token);
        const track = playback?.item;

        // Returns empty state when no song is playing
        if (!playback?.is_playing || track?.type !== 'track') {
            res.json({ track: null });
            return;
        }

        // Sends the fields needed for the dashboard card
        res.json({
            track: {
                id: track.id,
                title: track.name,
                artist: track.artists.map((artist: { name: string }) => artist.name).join(', '),
                cover: track.album.images[0]?.url ?? '',
            },
        });
    } catch {
        res.status(502).json({ message: 'Could not load what is playing from Spotify.' })
    }
};

export const lastPlayed = async (req: Request, res: Response) => {
    const token = req.session.spotifyAccessToken!;

    try {
        const entry = await getLastPlayed(token);

        // Handles empty listening history
        if (!entry?.track) {
            res.json({ track: null });
            return;
        }

        // Sends fields needed for dashboard card
        const { track, played_at } = entry;

        res.json({
            track: {
                id: track.id,
                title: track.name,
                artist: track.artists.map((artist: { name: string }) => artist.name).join(', '),
                cover: track.album.images[0]?.url ?? '',
                playedAt: played_at,
            },
        });
    } catch {
        res.status(502).json({ message: 'Could not load the last played track.' });
    }
};

// Compares the three time ranges to find new obsessions, all-time staples, and songs that fell off
// Compares the top 50 for each range: new obsessions, staples, fell off, and forgotten favorites (full lists)
export const findShifts = async (token: string) => {
    // Fetches the top 50 for each range at the same time
    const [short, medium, long] = await Promise.all([
        getTopTracks(token, 'short_term', 50),
        getTopTracks(token, 'medium_term', 50),
        getTopTracks(token, 'long_term', 50),
    ]);

    const shortTracks: SpotifyTrack[] = short.items;
    const mediumKeys = new Set((medium.items as SpotifyTrack[]).map(songKey));
    const longTracks: SpotifyTrack[] = long.items;
    const shortKeys = new Set(shortTracks.map(songKey));
    const longKeys = new Set(longTracks.map(songKey));

    return {
        // In your last 4 weeks, but not in your top for the year
        newObsessions: shortTracks.filter(track => !longKeys.has(songKey(track))),
        // In your top for all three ranges, in the order you play them most this year
        staples: longTracks.filter(track => shortKeys.has(songKey(track)) && mediumKeys.has(songKey(track))),
        // Big this year and in the last 6 months, but gone from your last 4 weeks
        fellOff: longTracks.filter(track => mediumKeys.has(songKey(track)) && !shortKeys.has(songKey(track))),
        // In your top for the year, but not in the last 6 months or 4 weeks
        forgotten: longTracks.filter(track => !mediumKeys.has(songKey(track)) && !shortKeys.has(songKey(track))),
    };
};

export const rotationShifts = async (req: Request, res: Response) => {
    const token = req.session.spotifyAccessToken!;

    try {
        const shifts = await findShifts(token);

        res.json({
            newObsessions: shifts.newObsessions.slice(0, SHIFT_LIST_SIZE).map(toTrack),
            staples: shifts.staples.slice(0, SHIFT_LIST_SIZE).map(toTrack),
            fellOff: shifts.fellOff.slice(0, SHIFT_LIST_SIZE).map(toTrack),
            forgotten: shifts.forgotten.slice(0, SHIFT_LIST_SIZE).map(toTrack),
        });
    } catch (error) {
        console.error('Rotation shifts failed:', error);
        res.status(502).json({ message: 'Could not compare your listening over time.' });
    }
};

// What can be saved as a playlist, and what to call it
const PLAYLIST_SOURCES = {
    rotation: 'My rotation',
    newObsessions: 'New obsessions',
    staples: 'All-time staples',
    fellOff: 'Fell off',
    forgotten: 'Forgotten favorites',
} as const;
type PlaylistSource = keyof typeof PLAYLIST_SOURCES;

const RANGE_NAMES: Record<TimeRange, string> = {
    short_term: '4 weeks',
    medium_term: '6 months',
    long_term: '1 year',
};

// Saves a list as a private Spotify playlist. Body: { source, timeRange? }
export const savePlaylist = async (req: Request, res: Response) => {
    const token = req.session.spotifyAccessToken!;
    const source = req.body?.source as PlaylistSource;
    const timeRange = (req.body?.timeRange ?? 'short_term') as TimeRange;

    if (!Object.hasOwn(PLAYLIST_SOURCES, source) || !Object.hasOwn(RANGE_NAMES, timeRange)) {
        res.status(400).json({ message: 'Unknown playlist.' });
        return;
    }

    // People who logged in before playlists existed need to approve the new permission
    const needsPermission = () =>
        res.status(403).json({ code: 'needs_permission', message: 'Log in again to let SongScape make playlists.' });
    if (!req.session.spotifyScopes?.split(' ').includes('playlist-modify-private')) {
        needsPermission();
        return;
    }

    try {
        const tracks: SpotifyTrack[] = source === 'rotation'
            ? (await getTopTracks(token, timeRange, 50)).items
            : (await findShifts(token))[source];

        if (tracks.length === 0) {
            res.status(422).json({ message: 'There are no songs in this list yet.' });
            return;
        }

        // "My rotation · 4 weeks" / "New obsessions", plus the date it was made
        const name = source === 'rotation'
            ? `${PLAYLIST_SOURCES.rotation} · ${RANGE_NAMES[timeRange]}`
            : PLAYLIST_SOURCES[source];
        const date = new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });

        const playlist = await createPlaylist(token, `${name} (SongScape)`, `Made with SongScape on ${date}.`);
        await addPlaylistItems(token, playlist.id, tracks.map(track => `spotify:track:${track.id}`));

        res.status(201).json({ url: playlist.external_urls.spotify, count: tracks.length });
    } catch (error) {
        if (error instanceof SpotifyPermissionError) {
            needsPermission();
            return;
        }
        console.error('Save playlist failed:', error);
        res.status(502).json({ message: 'Could not make the playlist. Try again.' });
    }
};


// Works out how old the music in your top 50 is: average year, oldest, newest, and songs per decade
export const eras = async (req: Request, res: Response) => {
    const token = req.session.spotifyAccessToken!;
    const timeRange = readTimeRange(req);

    if (!timeRange) {
        res.status(400).json({ message: 'Invalid time range.' });
        return;
    }

    try {
        const { items } = await getTopTracks(token, timeRange, 50);

        // Release dates look like "1993", "1993-08", or "1993-08-23", so the year is the first 4 characters
        const dated = (items as SpotifyTrack[])
            .map(track => ({ track, year: Number(track.album.release_date?.slice(0, 4)) }))
            .filter(({ year }) => Number.isInteger(year) && year > 1900);

        if (dated.length === 0) {
            res.json({ trackCount: 0, averageYear: null, oldest: null, newest: null, decades: [] });
            return;
        }

        const averageYear = Math.round(dated.reduce((sum, { year }) => sum + year, 0) / dated.length);

        // Keeps the higher-ranked song when two share the same year
        const oldest = dated.reduce((a, b) => (b.year < a.year ? b : a));
        const newest = dated.reduce((a, b) => (b.year > a.year ? b : a));

        // Counts songs per decade, oldest decade first
        const decadeCounts = new Map<number, number>();
        for (const { year } of dated) {
            const decade = Math.floor(year / 10) * 10;
            decadeCounts.set(decade, (decadeCounts.get(decade) ?? 0) + 1);
        }
        const decades = [...decadeCounts.entries()]
            .sort(([a], [b]) => a - b)
            .map(([decade, count]) => ({ decade, count }));

        res.json({
            trackCount: dated.length,
            averageYear,
            oldest: { ...toTrack(oldest.track), year: oldest.year },
            newest: { ...toTrack(newest.track), year: newest.year },
            decades,
        });
    } catch (error) {
        console.error('Eras failed:', error);
        res.status(502).json({ message: 'Could not work out your eras.' });
    }
};

// Returns your #1 track for each month, from saved snapshots
export const history = async (req: Request, res: Response) => {
    try {
        const userId = await getUserId(req);
        const rows = await getMonthlyNumberOnes(userId);

        res.json({
            months: rows.map(row => ({
                month: row.month,
                track: { id: row.spotify_id, title: row.name, artist: row.artist ?? '', cover: row.image ?? '' },
            })),
        });
    } catch (error) {
        console.error('History failed:', error);
        res.status(500).json({ message: 'Could not load your listening history.' });
    }
};

// Uses the browser's time zone if it's a real one, otherwise UTC
const readTimeZone = (req: Request) => {
    const timeZone = typeof req.query.tz === 'string' ? req.query.tz : 'UTC';
    try {
        new Intl.DateTimeFormat('en', { timeZone });
        return timeZone;
    } catch {
        return 'UTC';
    }
};

// Counts how many days in a row (ending today or yesterday) had at least one play
const countStreak = (days: string[], timeZone: string) => {
    const dayString = (date: Date) => date.toLocaleDateString('en-CA', { timeZone });
    const daySet = new Set(days);
    const cursor = new Date();

    // A streak still counts if you haven't listened yet today
    if (!daySet.has(dayString(cursor))) cursor.setDate(cursor.getDate() - 1);

    let streak = 0;
    while (daySet.has(dayString(cursor))) {
        streak++;
        cursor.setDate(cursor.getDate() - 1);
    }
    return streak;
};

// Returns when you listen (weekday x hour), minutes per week, and your streak
export const listeningClock = async (req: Request, res: Response) => {
    const timeZone = readTimeZone(req);

    try {
        const userId = await getUserId(req);

        // Grabs the latest plays first so the clock is up to date
        try {
            await syncPlays(userId, req.session.spotifyAccessToken!);
        } catch (error) {
            console.error('Play sync failed:', error);
        }

        const [heatmap, minutes, { days, firstDay, totalPlays }] = await Promise.all([
            getHeatmap(userId, timeZone),
            getWeeklyMinutes(userId),
            getListeningDays(userId, timeZone),
        ]);

        res.json({
            heatmap,
            minutesThisWeek: minutes.thisWeek,
            minutesLastWeek: minutes.lastWeek,
            streakDays: countStreak(days, timeZone),
            totalPlays,
            trackingSince: firstDay,
        });
    } catch (error) {
        console.error('Listening clock failed:', error);
        res.status(500).json({ message: 'Could not load your listening clock.' });
    }
};
