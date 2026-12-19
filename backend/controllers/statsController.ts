import type { Request, Response } from 'express';
import type {} from 'express-session';
import { getTopTracks, getTopArtists, getCurrentlyPlaying, getLastPlayed } from '../services/spotify';

// Loads top tracks from the signed-in user's Spotify account
export const topTracks = async (req: Request, res: Response) => {
    const token = req.session.spotifyAccessToken!;

    // Reads the requested range and defaults to four weeks
    const timeRange = req.query.time_range ?? 'short_term';

    // Rejects values Spotify doesn't support
    if (
        timeRange !== 'short_term' &&
        timeRange !== 'medium_term' &&
        timeRange !== 'long_term'
    ) {
        res.status(400).json({ message: 'Invalid time range.' });
        return;
    }

    try {
        const { items } = await getTopTracks(token, timeRange);

        res.json(items.map((track: {
            id: string;
            name: string;
            artists: { name: string }[];
            album: { images: { url: string }[] };
        }) => ({
            id: track.id,
            title: track.name,
            artist: track.artists.map(artist => artist.name).join(', '),
            cover: track.album.images[0]?.url ?? '',
        })));
    } catch (error) {
        console.error('Top tracks failed:', error);
        res.status(502).json({ message: 'Could not load top tracks from Spotify.' });
    }
};

// Returns the user's top artists
export const topArtists = async (req: Request, res: Response) => {
    const token = req.session.spotifyAccessToken!;

    // Reads the requested range and defaults to four weeks
    const timeRange = req.query.time_range ?? 'short_term';

    // Rejects values Spotify doesn't support
    if (
        timeRange !== 'short_term' &&
        timeRange !== 'medium_term' &&
        timeRange !== 'long_term'
    ) {
        res.status(400).json({ message: 'Invalid time range.' });
        return;
    }

    try {
        const { items } = await getTopArtists(token, timeRange);

        res.json(items.map((artist: {
            id: string;
            name: string;
            images: { url: string }[];
        }) => ({
            id: artist.id,
            name: artist.name,
            image: artist.images[0]?.url ?? null,
        })));
    } catch {
        res.status(502).json({ message: 'Could not load top artists from Spotify.'});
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

// Shape of a track as Spotify returns it
type SpotifyTrack = {
    id: string;
    name: string;
    artists: { name: string }[];
    album: { images: { url: string }[]; release_date?: string };
};

// How many tracks each group shows
const SHIFT_LIST_SIZE = 5;

// Matches the same song even when Spotify lists it under a different ID (single vs album)
const songKey = (track: SpotifyTrack) =>
    `${track.name.toLowerCase()}|${track.artists[0]?.name.toLowerCase() ?? ''}`;

const toTrack = (track: SpotifyTrack) => ({
    id: track.id,
    title: track.name,
    artist: track.artists.map(artist => artist.name).join(', '),
    cover: track.album.images[0]?.url ?? '',
});

// Compares the three time ranges to find new obsessions, all-time staples, and songs that fell off
export const rotationShifts = async (req: Request, res: Response) => {
    const token = req.session.spotifyAccessToken!;

    try {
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

        // In your last 4 weeks, but not in your top for the year
        const newObsessions = shortTracks
            .filter(track => !longKeys.has(songKey(track)))
            .slice(0, SHIFT_LIST_SIZE);

        // In your top for all three ranges, in the order you play them most this year
        const staples = longTracks
            .filter(track => shortKeys.has(songKey(track)) && mediumKeys.has(songKey(track)))
            .slice(0, SHIFT_LIST_SIZE);

        // In your top for the year, but gone from your last 4 weeks
        const fellOff = longTracks
            .filter(track => !shortKeys.has(songKey(track)))
            .slice(0, SHIFT_LIST_SIZE);

        res.json({
            newObsessions: newObsessions.map(toTrack),
            staples: staples.map(toTrack),
            fellOff: fellOff.map(toTrack),
        });
    } catch (error) {
        console.error('Rotation shifts failed:', error);
        res.status(502).json({ message: 'Could not compare your listening over time.' });
    }
};


// Reads ?time_range= and returns it, or null if Spotify doesn't support it
const readTimeRange = (req: Request) => {
    const timeRange = req.query.time_range ?? 'short_term';
    return timeRange === 'short_term' || timeRange === 'medium_term' || timeRange === 'long_term'
        ? timeRange
        : null;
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
