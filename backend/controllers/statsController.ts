import type { Request, Response } from 'express';
import type {} from 'express-session';
import { getTopTracks, getTopArtists, getCurrentlyPlaying, getLastPlayed } from '../services/spotify';

// Loads top tracks from the signed-in user's Spotify account
export const topTracks = async (req: Request, res: Response) => {
    const token = req.session.spotifyAccessToken;

    if (!token) {
        res.status(401).json({ message: 'Connect Spotify first.' });
        return;
    }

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
    const token = req.session.spotifyAccessToken;

    if (!token) {
        res.status(401).json({ message: 'Connect Spotify first.' });
        return;
    }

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
    const token = req.session.spotifyAccessToken;

    if (!token) {
        res.status(401).json({ message: 'Connect Spotify first.' });
        return;
    }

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
    const token = req.session.spotifyAccessToken;

    if (!token) {
        res.status(401).json({ message: 'Connect Spotify first.' });
        return;
    }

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