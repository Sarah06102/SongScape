// Recently played, play counts, and artist pages
import type { Request, Response } from 'express';
import { getTopArtists, getTopTracks, type TimeRange } from '../services/spotify';
import { getUserId } from '../services/currentUser';
import { syncPlays } from '../services/playSync';
import { getArtistPlayCount, getPlayCounts, getRecentPlays } from '../models/plays';
import { getArtistRankHistory } from '../models/snapshots';
import { songKey, toArtist, toTrack, type SpotifyArtist, type SpotifyTrack } from './statsController';

const RANGES: TimeRange[] = ['short_term', 'medium_term', 'long_term'];

// Your latest saved plays, newest first
export const recentPlays = async (req: Request, res: Response) => {
    try {
        const userId = await getUserId(req);

        // Saves the newest plays first so the list is current
        try {
            await syncPlays(userId, req.session.spotifyAccessToken!);
        } catch (error) {
            console.error('Play sync failed:', error);
        }

        const rows = await getRecentPlays(userId, 20);
        res.json({
            plays: rows.map(row => ({
                id: row.track_id,
                title: row.name,
                artist: row.artist,
                cover: row.image ?? '',
                playedAt: row.played_at,
            })),
        });
    } catch (error) {
        console.error('Recent plays failed:', error);
        res.status(500).json({ message: 'Could not load your recent plays.' });
    }
};

// Your most-played songs over the last 30 days, counted from saved plays
export const playCounts = async (req: Request, res: Response) => {
    const days = 30;
    try {
        const userId = await getUserId(req);
        const { tracks, totalPlays, uniqueTracks } = await getPlayCounts(userId, days, 10);

        res.json({
            days,
            totalPlays,
            uniqueTracks,
            tracks: tracks.map(row => ({
                track: { id: row.track_id, title: row.name, artist: row.artist, cover: row.image ?? '' },
                plays: row.plays,
            })),
        });
    } catch (error) {
        console.error('Play counts failed:', error);
        res.status(500).json({ message: 'Could not count your plays.' });
    }
};

// Everything SongScape knows about one artist: ranks, your songs by them, plays, and rank history
export const artistDetail = async (req: Request, res: Response) => {
    const token = req.session.spotifyAccessToken!;
    const artistId = String(req.params.id ?? '');

    if (!/^[A-Za-z0-9]{1,40}$/.test(artistId)) {
        res.status(400).json({ message: 'Unknown artist.' });
        return;
    }

    try {
        // Top 50 artists and tracks for every range, all at once
        const [artistLists, trackLists] = await Promise.all([
            Promise.all(RANGES.map(range => getTopArtists(token, range, 50).then(data => data.items as SpotifyArtist[]))),
            Promise.all(RANGES.map(range => getTopTracks(token, range, 50).then(data => data.items as SpotifyTrack[]))),
        ]);

        // Rank in each range (null if not in your top 50)
        const ranks = Object.fromEntries(RANGES.map((range, i) => {
            const index = artistLists[i].findIndex(artist => artist.id === artistId);
            return [range, index === -1 ? null : index + 1];
        })) as Record<TimeRange, number | null>;

        // Your songs by this artist, with their rank in each range
        const songs = new Map<string, { track: ReturnType<typeof toTrack>; ranks: Record<TimeRange, number | null> }>();
        RANGES.forEach((range, i) => {
            trackLists[i].forEach((track, index) => {
                if (!track.artists.some(artist => artist.id === artistId)) return;
                const key = songKey(track);
                const entry = songs.get(key) ?? { track: toTrack(track), ranks: { short_term: null, medium_term: null, long_term: null } };
                entry.ranks[range] = index + 1;
                songs.set(key, entry);
            });
        });

        // Name and photo from the artist lists, or the name from one of the songs
        const listed = artistLists.flat().find(artist => artist.id === artistId);
        const fromSong = trackLists.flat().flatMap(track => track.artists).find(artist => artist.id === artistId);
        const name = listed?.name ?? fromSong?.name;

        if (!name) {
            res.status(404).json({ message: 'This artist isn\'t in your top 50 for any time range.' });
            return;
        }

        // Best rank first
        const bestRank = (entry: { ranks: Record<TimeRange, number | null> }) =>
            Math.min(...RANGES.map(range => entry.ranks[range] ?? 999));
        const tracks = [...songs.values()].sort((a, b) => bestRank(a) - bestRank(b));

        // Plays and rank history come from the database; the page still works without them
        let playsLast30Days: number | null = null;
        let history: { date: string; rank: number | null }[] = [];
        try {
            const userId = await getUserId(req);
            [playsLast30Days, history] = await Promise.all([
                getArtistPlayCount(userId, name, 30),
                getArtistRankHistory(userId, artistId, 'short_term'),
            ]);
        } catch (error) {
            console.error('Artist history failed:', error);
        }

        res.json({
            artist: listed ? toArtist(listed) : { id: artistId, name, image: null },
            ranks,
            tracks,
            playsLast30Days,
            history,
        });
    } catch (error) {
        console.error('Artist detail failed:', error);
        res.status(502).json({ message: 'Could not load this artist.' });
    }
};
