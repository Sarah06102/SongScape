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
