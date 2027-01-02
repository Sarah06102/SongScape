// Adds Songscape's fields to the express-session type so every file can see them
import 'express-session';

declare module 'express-session' {
    interface SessionData {
        spotifyAccessToken?: string;
        spotifyTokenExpiresAt?: number;
        spotifyRefreshToken?: string;
        // Permissions the user granted, space-separated (e.g. "user-top-read playlist-modify-private")
        spotifyScopes?: string;
        // SongScape's own ID for the user, from the users table
        userId?: number;
    }
}
