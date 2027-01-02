// Taste match: compares your top artists and tracks with a friend's
import type { Request, Response } from 'express';
import { randomBytes } from 'node:crypto';
import { getTopArtists, getTopTracks, type TimeRange } from '../services/spotify';
import { getUserId } from '../services/currentUser';
import { findUserByMatchCode, getDisplayName, getOrCreateMatchCode } from '../models/users';
import { getLatestSnapshot, saveSnapshot } from '../models/snapshots';
import { toArtist, toTrack, type SpotifyArtist, type SpotifyTrack } from './statsController';

// Ranges to compare, in order of preference (6 months is the steadiest picture of someone's taste)
const PREFERRED_RANGES: TimeRange[] = ['medium_term', 'short_term', 'long_term'];
const RANGE_NAMES: Record<TimeRange, string> = { short_term: '4 weeks', medium_term: '6 months', long_term: '1 year' };

// Same song even if the two lists use different IDs
const trackKey = (name: string, artist: string | null) => `${name.toLowerCase()}|${(artist ?? '').toLowerCase()}`;

// Share of items the two lists have in common (0 to 1)
const overlap = (a: Set<string>, b: Set<string>) => {
    const union = new Set([...a, ...b]).size;
    if (union === 0) return 0;
    return [...a].filter(item => b.has(item)).length / union;
};

// Your code for friends to compare with you
export const myMatchCode = async (req: Request, res: Response) => {
    try {
        const userId = await getUserId(req);
        const code = await getOrCreateMatchCode(userId, randomBytes(8).toString('base64url'));
        res.json({ code });
    } catch (error) {
        console.error('Match code failed:', error);
        res.status(500).json({ message: 'Could not make your match link.' });
    }
};

// Compares you with the owner of a match code
export const compareWithCode = async (req: Request, res: Response) => {
    const token = req.session.spotifyAccessToken!;
    const code = String(req.params.code ?? '');

    try {
        const userId = await getUserId(req);
        const friend = /^[A-Za-z0-9_-]{6,40}$/.test(code) ? await findUserByMatchCode(code) : null;

        if (!friend) {
            res.status(404).json({ code: 'not_found', message: 'This match link doesn\'t work. Ask your friend for a new one.' });
            return;
        }
        if (friend.id === userId) {
            res.status(400).json({ code: 'own', message: 'This is your own link. Send it to a friend to compare.' });
            return;
        }

        const friendName = friend.display_name ?? 'Your friend';

        // Uses the friend's saved top artists (they're not logged in here, so Spotify can't be asked)
        let range: TimeRange | null = null;
        let friendArtists = null;
        for (const candidate of PREFERRED_RANGES) {
            friendArtists = await getLatestSnapshot(friend.id, 'artists', candidate);
            if (friendArtists) { range = candidate; break; }
        }
        if (!range || !friendArtists) {
            res.status(409).json({ code: 'friend_no_data', message: `${friendName} needs to open their SongScape dashboard once first.` });
            return;
        }
        const friendTracks = (await getLatestSnapshot(friend.id, 'tracks', range))?.items ?? [];

        // Your live top 50 for the same range
        const [myArtistData, myTrackData] = await Promise.all([
            getTopArtists(token, range, 50),
            getTopTracks(token, range, 50),
        ]);
        const myArtists = (myArtistData.items as SpotifyArtist[]).map(toArtist);
        const myTracks = (myTrackData.items as SpotifyTrack[]).map(toTrack);

        // Saves yours too, so your friend can compare back with you
        try {
            await Promise.all([
                saveSnapshot(userId, 'artists', range, myArtists.map(a => ({ spotifyId: a.id, name: a.name, artist: null, image: a.image }))),
                saveSnapshot(userId, 'tracks', range, myTracks.map(t => ({ spotifyId: t.id, name: t.title, artist: t.artist, image: t.cover }))),
            ]);
        } catch (error) {
            console.error('Could not save snapshot during match:', error);
        }

        const friendArtistIds = new Set(friendArtists.items.map(item => item.spotifyId));
        const friendTrackKeys = new Set(friendTracks.map(item => trackKey(item.name, item.artist)));
        const myArtistIds = new Set(myArtists.map(artist => artist.id));
        const myTrackKeys = new Set(myTracks.map(track => trackKey(track.title, track.artist)));

        // Weighted toward artists, then stretched so normal overlaps don't look tiny
        const raw = 0.7 * overlap(myArtistIds, friendArtistIds) + 0.3 * overlap(myTrackKeys, friendTrackKeys);
        const score = Math.min(100, Math.round(Math.sqrt(raw) * 100));

        res.json({
            friendName,
            yourName: await getDisplayName(userId),
            range,
            rangeLabel: RANGE_NAMES[range],
            friendUpdatedOn: friendArtists.takenOn,
            score,
            sharedArtistCount: myArtists.filter(artist => friendArtistIds.has(artist.id)).length,
            sharedArtists: myArtists.filter(artist => friendArtistIds.has(artist.id)).slice(0, 8),
            sharedTracks: myTracks.filter(track => friendTrackKeys.has(trackKey(track.title, track.artist))).slice(0, 5),
            // Songs your friend loves that aren't in your top 50
            theirPicks: friendTracks
                .filter(item => !myTrackKeys.has(trackKey(item.name, item.artist)))
                .slice(0, 5)
                .map(item => ({ id: item.spotifyId, title: item.name, artist: item.artist ?? '', cover: item.image ?? '' })),
        });
    } catch (error) {
        console.error('Taste match failed:', error);
        res.status(502).json({ message: 'Could not compare your tastes. Try again.' });
    }
};
