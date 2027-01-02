// Routes called by a scheduler (cron-job.org), not by the browser
import { Router } from 'express';
import { timingSafeEqual } from 'node:crypto';
import { syncEveryone } from '../services/playSync';

const router = Router();

// True when the request carries "Authorization: Bearer <SYNC_SECRET>"
const hasSyncSecret = (header: string | undefined) => {
    const secret = process.env.SYNC_SECRET;
    if (!secret || !header?.startsWith('Bearer ')) return false;

    const given = Buffer.from(header.slice('Bearer '.length));
    const expected = Buffer.from(secret);
    return given.length === expected.length && timingSafeEqual(given, expected);
};

// Saves everyone's recent plays. Calling it every ~14 minutes also keeps a free Render server awake
router.post('/sync', async (req, res) => {
    if (!hasSyncSecret(req.get('authorization'))) {
        res.status(401).json({ message: 'Not allowed.' });
        return;
    }

    try {
        await syncEveryone();
        res.status(204).end();
    } catch (error) {
        console.error('Scheduled play sync failed:', error);
        res.status(500).json({ message: 'Sync failed.' });
    }
});

export default router;
