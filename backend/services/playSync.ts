// Collects plays from Spotify's recently played list (it only keeps the last 50, so this runs regularly)
import { getUsersWithRefreshTokens, saveRefreshToken } from '../models/users';
import { savePlays } from '../models/plays';
import { getRecentlyPlayed, refreshSpotifyToken } from './spotify';
import { decryptToken, encryptToken } from './tokenCrypto';

const SYNC_EVERY_MS = 30 * 60 * 1000;

type RecentlyPlayedItem = {
    played_at: string;
    track: {
        id: string;
        name: string;
        duration_ms: number;
        artists: { name: string }[];
        album: { images: { url: string }[] };
    };
};

// Fetches the last 50 plays and saves any new ones
export const syncPlays = async (userId: number, accessToken: string) => {
    const { items } = await getRecentlyPlayed(accessToken);

    return savePlays(userId, (items as RecentlyPlayedItem[]).map(({ played_at, track }) => ({
        playedAt: played_at,
        trackId: track.id,
        name: track.name,
        artist: track.artists.map(artist => artist.name).join(', '),
        image: track.album.images[0]?.url ?? null,
        durationMs: track.duration_ms,
    })));
};

// Syncs every user with a saved refresh token, one at a time
export const syncEveryone = async () => {
    const users = await getUsersWithRefreshTokens();

    for (const user of users) {
        try {
            const tokens = await refreshSpotifyToken(decryptToken(user.refresh_token_encrypted));

            // Keeps the stored token current if Spotify sends a new one
            if (tokens.refresh_token) {
                await saveRefreshToken(user.id, encryptToken(tokens.refresh_token));
            }

            const added = await syncPlays(user.id, tokens.access_token);
            if (added > 0) console.log(`Saved ${added} new plays for user ${user.id}`);
        } catch (error) {
            console.error(`Background play sync failed for user ${user.id}:`, error);
        }
    }
};

// Syncs shortly after the server starts, then every 30 minutes while it runs
export const startBackgroundSync = () => {
    const run = () => syncEveryone().catch(error => console.error('Background play sync failed:', error));
    setTimeout(run, 10_000);
    setInterval(run, SYNC_EVERY_MS);
};
