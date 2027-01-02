
import authRoutes from './routes/auth';
import express from 'express';
import dotenv from 'dotenv';
import cookieParser from 'cookie-parser';
import statsRoutes from './routes/stats';
import internalRoutes from './routes/internal';
import matchRoutes from './routes/match';
import session from 'express-session';
import connectPgSimple from 'connect-pg-simple';
import { pool } from './config/db';
import { runMigrations } from './db/migrations';
import { startBackgroundSync } from './services/playSync';

dotenv.config();
const app = express();
const isProduction = process.env.NODE_ENV === 'production';

const sessionSecret = process.env.SESSION_SECRET;
if (!sessionSecret) throw new Error('Missing SESSION_SECRET');

// Online, requests arrive through Vercel and Render's proxies, so trust them to say it was HTTPS
if (isProduction) app.set('trust proxy', true);

// Keeps sessions in Postgres, so restarts and deploys don't log everyone out
const PgStore = connectPgSimple(session);

app.use(session({
    store: new PgStore({ pool, createTableIfMissing: true }),
    secret: sessionSecret,
    resave: false,
    saveUninitialized: false,
    cookie: {
        httpOnly: true,
        sameSite: 'lax',
        secure: isProduction,
        maxAge: 30 * 24 * 60 * 60 * 1000, // 30 days
    },
}));

// Mount routes
app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok' });
});

// Reads cookies from incoming requests
app.use(cookieParser());
// Reads JSON request bodies (used by saving playlists)
app.use(express.json());
app.use('/api/auth', authRoutes);
app.use('/api/stats', statsRoutes);
app.use('/api/internal', internalRoutes);
app.use('/api/match', matchRoutes);

// Start server once the database is up to date
const PORT = Number(process.env.PORT ?? 3001);

runMigrations()
    .then(() => {
        app.listen(PORT, () => {
            console.log(`SongScape backend running on port ${PORT}`);

            // Saves plays every 30 minutes so the listening clock has data
            startBackgroundSync();
        });
    })
    .catch(error => {
        console.error('Could not start: database migration failed.', error);
        process.exit(1);
    });
