// Checks session before a route runs - if user signed in route can use their user ID
import type { Request, Response, NextFunction } from 'express';
import type {} from 'express-session';
import { refreshSpotifyToken } from '../services/spotify';
import { saveRefreshToken } from '../models/users';
import { encryptToken } from '../services/tokenCrypto';

// Refreshes a minute early so a token doesn't expire mid-request
const REFRESH_MARGIN_MS = 60_000;

export const requireAuth = async (req: Request, res: Response, next: NextFunction) => {
    const { spotifyAccessToken, spotifyRefreshToken, spotifyTokenExpiresAt } = req.session;

    // Not logged in
    if (!spotifyAccessToken) {
        res.status(401).json({ message: 'Connect Spotify first.' });
        return;
    }

    // Token still good, continue to the route
    const expiresSoon = !spotifyTokenExpiresAt || Date.now() > spotifyTokenExpiresAt - REFRESH_MARGIN_MS;
    if (!expiresSoon) {
        next();
        return;
    }

    // Can't refresh without a refresh token, so the user has to log in again
    if (!spotifyRefreshToken) {
        res.status(401).json({ message: 'Session expired. Connect Spotify again.' });
        return;
    }

    try {
        const tokens = await refreshSpotifyToken(spotifyRefreshToken);

        req.session.spotifyAccessToken = tokens.access_token;
        req.session.spotifyTokenExpiresAt = Date.now() + tokens.expires_in * 1000;
        if (tokens.scope) req.session.spotifyScopes = tokens.scope;

        // Spotify only sometimes sends a new refresh token
        if (tokens.refresh_token) {
            req.session.spotifyRefreshToken = tokens.refresh_token;

            // Keeps the background sync's copy current too
            if (req.session.userId) {
                await saveRefreshToken(req.session.userId, encryptToken(tokens.refresh_token)).catch(error =>
                    console.error('Could not update stored refresh token:', error),
                );
            }
        }

        next();
    } catch (error) {
        console.error('Token refresh failed:', error);
        res.status(401).json({ message: 'Session expired. Connect Spotify again.' });
    }
};
