import type { Request, Response } from 'express';
import { randomBytes } from 'node:crypto';

// Handles Spotify callback
export const spotifyCallback = (req: Request, res: Response) => {
    // Reads state from URL and the cookie
    const returnedState = req.query.state;
    const savedState = req.cookies.spotify_oauth_state;

    // Clears the cookie after reading it
    res.clearCookie('spotify_oauth_state', { path:'/api/auth/callback' });

    // Rejects a missing or mismatched state
    if (typeof returnedState != 'string' || !savedState || returnedState !== savedState) {
        res.status(400).send('Could not verify the login attempt. Start again.');
        return;
    }

    // Confirms states match
    res.send('State matched');
};

// Starts Spotify login
export const spotifyLogin = (_req: Request, res: Response) => {
    // Read Spotify settings
    const clientId = process.env.CLIENT_ID;
    const redirectUri = process.env.SPOTIFY_REDIRECT_URI;

    // Checks that settings are present
    if (!clientId || !redirectUri) {
        res.status(500).send('Missing CLIENT_ID or SPOTIFY_REDIRECT_URI');
        return;
    }

    // Saves a random value for callback to verify
    const state = randomBytes(32).toString('hex');
    res.cookie('spotify_oauth_state', state, {
        httpOnly: true,
        sameSite: 'lax',
        maxAge: 10 * 60 * 1000,
        path: '/api/auth/callback',
    });

    // Builds Spotify login URL
    const url = new URL('https://accounts.spotify.com/authorize');
    url.search = new URLSearchParams({
        client_id: clientId,
        redirect_uri: redirectUri,
        response_type: 'code',
        scope: 'user-top-read',
        state,
    }).toString();

    // Sends browser to Spotify
    res.redirect(url.toString());
};

