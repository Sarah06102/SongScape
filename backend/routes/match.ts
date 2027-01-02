// Taste match between two SongScape users
import { Router } from 'express';
import { compareWithCode, myMatchCode } from '../controllers/matchController';
import { requireAuth } from '../middleware/requireAuth';

const router = Router();
router.use(requireAuth);

// Your own match code, to share with a friend
router.get('/code', myMatchCode);

// Compares you with the friend who owns this code
router.get('/:code', compareWithCode);

export default router;
