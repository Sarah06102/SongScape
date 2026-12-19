import authRoutes from './routes/auth';
import express from 'express';
import dotenv from 'dotenv';
import cookieParser from 'cookie-parser';
import statsRoutes from './routes/stats';
import session from 'express-session';

declare module 'express-session' {
    interface SessionData {
        spotifyAccessToken?: string;
        spotifyTokenExpiresAt?: number; 
        spotifyRefreshToken?: string;
    }
}

dotenv.config();
const app = express();

const sessionSecret = process.env.SESSION_SECRET;
if (!sessionSecret) throw new Error('Missing SESSION_SECRET');

app.use(session({
    secret: sessionSecret,
    resave: false,
    saveUninitialized: false,
    cookie: { httpOnly: true, sameSite: 'lax' },
}));

// Mount routes
app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok' });
});

// Reads cookies from incoming requests
app.use(cookieParser());
app.use('/api/auth', authRoutes);
app.use('/api/stats', statsRoutes);

// Start server 
const PORT = Number(process.env.PORT ?? 3001);
app.listen(PORT, () =>  {
    console.log(`SongScape backend running on port ${PORT}`);
});