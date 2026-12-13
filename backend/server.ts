import authRoutes from './routes/auth';
import express from 'express';
import dotenv from 'dotenv';
import cookieParser from 'cookie-parser';

dotenv.config();
const app = express();

// Mount routes
app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok' });
});

// Reads cookies from incoming requests
app.use(cookieParser());
app.use('/api/auth', authRoutes);

// Start server 
const PORT = Number(process.env.PORT ?? 3001);
app.listen(PORT, () =>  {
    console.log(`SongScape backend running on port ${PORT}`);
});