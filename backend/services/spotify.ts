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
}

// Lists the time ranges Spotify accepts
export type TimeRange = 'short_term' | 'medium_term' | 'long_term';

// Gets the user's top five tracks
export const getTopTracks = async (accessToken: string, timeRange: TimeRange = 'short_term') => {
    const response = await fetch(
        `https://api.spotify.com/v1/me/top/tracks?limit=5&time_range=${timeRange}`, 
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
}

// Gets the user's top artists
export const getTopArtists = async (accessToken: string, timeRange: TimeRange = 'short_term') => {
    const response = await fetch(
        `https://api.spotify.com/v1/me/top/artists?limit=4&time_range=${timeRange}`,
        {
            headers: { Authorization: `Bearer ${accessToken}` },
        }
    );

    if (!response.ok) {
        throw new Error(`Spotify top artists request failed (${response.status})`);
    }

    return response.json();
}