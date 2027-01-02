// Make requests to Spotify

// Exchanges Spotify's authorization code for tokens
export const exchangeSpotifyCode = async (code: string) => {
    const { CLIENT_ID, CLIENT_SECRET, SPOTIFY_REDIRECT_URI } = process.env;

    if (!CLIENT_ID || !CLIENT_SECRET || !SPOTIFY_REDIRECT_URI) {
        throw new Error('Missing Spotify settings in .env');
    }

    // Encodes app credentials for Spotify
    const credentials = Buffer.from(`${CLIENT_ID}:${CLIENT_SECRET}`).toString('base64');

    const response = await fetch('https://accounts.spotify.com/api/token', {
        method: 'POST',
        headers: {
            Authorization: `Basic ${credentials}`,
            'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: new URLSearchParams({
            grant_type: 'authorization_code',
            code,
            redirect_uri: SPOTIFY_REDIRECT_URI,
        }),
    });

    if (!response.ok) {
        throw new Error(`Spotify token exchange failed (${response.status})`);
    }

    return response.json();
};

// Lists the time ranges Spotify accepts
export type TimeRange = 'short_term' | 'medium_term' | 'long_term';

// Gets the user's top tracks (five by default, up to 50)
export const getTopTracks = async (accessToken: string, timeRange: TimeRange = 'short_term', limit = 5) => {
    const response = await fetch(
        `https://api.spotify.com/v1/me/top/tracks?limit=${limit}&time_range=${timeRange}`, 
        {
            headers: { Authorization: `Bearer ${accessToken}` },
        }
    );

    if (response.status === 429) {
        console.log('Spotify retry delay (seconds):', response.headers.get('Retry-After'));
    }

    if (!response.ok) {
        throw new Error(`Spotify top tracks request failed (${response.status})`);
    }

    return response.json();
};

// Gets the user's top artists
export const getTopArtists = async (accessToken: string, timeRange: TimeRange = 'short_term', limit = 4) => {
    const response = await fetch(
        `https://api.spotify.com/v1/me/top/artists?limit=${limit}&time_range=${timeRange}`,
        {
            headers: { Authorization: `Bearer ${accessToken}` },
        }
    );

    if (!response.ok) {
        throw new Error(`Spotify top artists request failed (${response.status})`);
    }

    return response.json();
};

// Gets current playback from Spotify
export const getCurrentlyPlaying = async (accessToken: string) => {
    const response = await fetch(
        'https://api.spotify.com/v1/me/player/currently-playing',
        {
            headers: { Authorization: `Bearer ${accessToken}` },
        },
    );

    // Handles Spotify returning empty response
    if (response.status === 204) {
        return null;
    }

    if (!response.ok) {
        throw new Error(`Spotify currently playing request failed (${response.status})`);
    }

    return response.json();
};

// Gets last track played by the user
export const getLastPlayed = async (accessToken: string) => {
    const response = await fetch(
        'https://api.spotify.com/v1/me/player/recently-played?limit=1',
        {
            headers: { Authorization: `Bearer ${accessToken}` },
        },
    );

    if (!response.ok) {
        throw new Error(`Spotify recently played request failed (${response.status})`);
    }

    // Returns track and the timestamp, or null if the history is empty
    const { items } = await response.json();
    return items[0] ?? null;
};

// Gets a new access token when the old one expires
export const refreshSpotifyToken = async (refreshToken: string) => {
    const { CLIENT_ID, CLIENT_SECRET } = process.env;

    if (!CLIENT_ID || !CLIENT_SECRET) {
        throw new Error('Missing Spotify settings in .env');
    }

    // Encodes app credentials for Spotify
    const credentials = Buffer.from(`${CLIENT_ID}:${CLIENT_SECRET}`).toString('base64');

    const response = await fetch('https://accounts.spotify.com/api/token', {
        method: 'POST',
        headers: {
            Authorization: `Basic ${credentials}`,
            'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: new URLSearchParams({
            grant_type: 'refresh_token',
            refresh_token: refreshToken,
        }),
    });

    if (!response.ok) {
        throw new Error(`Spotify token refresh failed (${response.status})`);
    }

    return response.json();
};

// Gets the signed-in user's Spotify profile
export const getProfile = async (accessToken: string) => {
    const response = await fetch('https://api.spotify.com/v1/me', {
        headers: { Authorization: `Bearer ${accessToken}` },
    });

    if (!response.ok) {
        throw new Error(`Spotify profile request failed (${response.status})`);
    }

    return response.json();
};

// Gets the user's last 50 plays (the most Spotify keeps)
export const getRecentlyPlayed = async (accessToken: string) => {
    const response = await fetch('https://api.spotify.com/v1/me/player/recently-played?limit=50', {
        headers: { Authorization: `Bearer ${accessToken}` },
    });

    if (!response.ok) {
        throw new Error(`Spotify recently played request failed (${response.status})`);
    }

    return response.json();
};

// Thrown when Spotify says the user hasn't granted a permission we need
export class SpotifyPermissionError extends Error {}

// Creates a private playlist for the signed-in user and returns it (id, external_urls)
export const createPlaylist = async (accessToken: string, name: string, description: string) => {
    const response = await fetch('https://api.spotify.com/v1/me/playlists', {
        method: 'POST',
        headers: { Authorization: `Bearer ${accessToken}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, description, public: false }),
    });

    if (response.status === 403) throw new SpotifyPermissionError('Missing playlist permission');
    if (!response.ok) throw new Error(`Spotify create playlist failed (${response.status})`);

    return response.json() as Promise<{ id: string; external_urls: { spotify: string } }>;
};

// Adds tracks to a playlist, 100 at a time (Spotify's limit per request)
export const addPlaylistItems = async (accessToken: string, playlistId: string, uris: string[]) => {
    for (let start = 0; start < uris.length; start += 100) {
        const response = await fetch(`https://api.spotify.com/v1/playlists/${playlistId}/items`, {
            method: 'POST',
            headers: { Authorization: `Bearer ${accessToken}`, 'Content-Type': 'application/json' },
            body: JSON.stringify({ uris: uris.slice(start, start + 100) }),
        });

        if (response.status === 403) throw new SpotifyPermissionError('Missing playlist permission');
        if (!response.ok) throw new Error(`Spotify add playlist items failed (${response.status})`);
    }
};
