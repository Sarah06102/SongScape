import type { Request, Response } from 'express';
import { getTopTracks, getTopArtists } from '../services/spotify';

// Loads top tracks from the signed-in user's Spotify account
export const topTracks = async (req: Request, res: Response) => {
    const token = req.session.spotifyAccessToken;

    if (!token) {
        res.status(401).json({ message: 'Connect Spotify first.' });
        return;
    }

    try {
        const { items } = await getTopTracks(token);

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
    } catch {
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

    try {
        const { items } = await getTopArtists(token);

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