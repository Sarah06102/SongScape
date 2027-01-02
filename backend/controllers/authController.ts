import type { Request, Response } from 'express';
import type {} from 'express-session';
import { randomBytes } from 'node:crypto';
import { exchangeSpotifyCode, getProfile } from '../services/spotify';
import { getUserId } from '../services/currentUser';
import { saveRefreshToken } from '../models/users';
import { encryptToken } from '../services/tokenCrypto';

// Handles Spotify callback
export const spotifyCallback = async (req: Request, res: Response) => {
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

    // Reads authorization code received by Spotify
    const code = req.query.code;

    if (typeof code !== 'string' || !code) {
        res.status(400).send('Spotify did not return an authorization code.');
        return;
    }

    // Gets an access token from Spotify
    try {
        const tokens = await exchangeSpotifyCode(code);

        if (!tokens?.access_token) {
            throw new Error('Spotify did not return an access token');
        }

        // Creates a fresh session after sign-in
        await new Promise<void>((resolve, reject) => {
            req.session.regenerate(error => {
                if (error) reject(error);
                else resolve();
            });
        });

        // Stores the Spotify token for the dashboard's stats requests
        req.session.spotifyAccessToken = tokens.access_token;
        req.session.spotifyTokenExpiresAt = Date.now() + tokens.expires_in * 1000;
        req.session.spotifyRefreshToken = tokens.refresh_token;
        req.session.spotifyScopes = tokens.scope ?? '';

        // Remembers the refresh token (encrypted) so plays keep syncing in the background.
        // Login still works if the database is down.
        try {
            const userId = await getUserId(req);
            if (tokens.refresh_token) await saveRefreshToken(userId, encryptToken(tokens.refresh_token));
        } catch (error) {
            console.error('Could not save user for background sync:', error);
        }

        // Saves the session before redirecting
        await new Promise<void>((resolve, reject) => {
            req.session.save(error => {
                if (error) reject(error);
                else resolve();
            });
        });

        // Opens the dashboard after Spotify login (FRONTEND_URL is the live site's address once deployed)
        const frontendUrl = process.env.FRONTEND_URL ?? 'http://127.0.0.1:5173';
        res.redirect(`${frontendUrl}/dashboard`);
    } catch (error) {
        console.error(error);
        res.status(502).send('Could not get Spotify access token.');
    }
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
        scope: 'user-top-read user-read-currently-playing user-read-recently-played playlist-modify-private',
        state,
        // Always shows Spotify's approval screen, which has a "Not you?" link for switching accounts
        show_dialog: 'true',
    }).toString();

    // Sends browser to Spotify
    res.redirect(url.toString());
};

// Ends the Songscape session
export const logout = (req: Request, res: Response) => {
    req.session.destroy(error => {
        if (error) {
            console.error('Logout failed:', error);
            res.status(500).json({ message: 'Could not log out.' });
            return;
        }

        // Removes the session cookie from the browser
        res.clearCookie('connect.sid');
        res.status(204).end();
    });
};

// Returns the signed-in user's name and profile picture
export const me = async (req: Request, res: Response) => {
    try {
        const profile = await getProfile(req.session.spotifyAccessToken!);

        res.json({
            id: profile.id,
            name: profile.display_name ?? profile.id,
            avatar: profile.images?.[0]?.url ?? null,
        });
    } catch (error) {
        console.error('Profile failed:', error);
        res.status(502).json({ message: 'Could not load your Spotify profile.' });
    }
};