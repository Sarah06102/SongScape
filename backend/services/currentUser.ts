// Works out which SongScape user is signed in
import type { Request } from 'express';
import { upsertUser } from '../models/users';
import { getProfile } from './spotify';

// Returns the user's database ID, looking it up from Spotify the first time and remembering it in the session
export const getUserId = async (req: Request) => {
    if (req.session.userId) return req.session.userId;

    const profile = await getProfile(req.session.spotifyAccessToken!);
    const userId = await upsertUser(profile.id, profile.display_name ?? null);

    req.session.userId = userId;
    return userId;
};
