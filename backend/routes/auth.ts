// Sends browser to Spotify for login, handles callback, finds/creates user, starts Songscape session, and handles logout
import { logout, me, spotifyCallback, spotifyLogin } from "../controllers/authController";
import { Router } from "express";
import { requireAuth } from "../middleware/requireAuth";

// Creates auth router
const router = Router();

// Registers Spotify callback route
router.get('/callback', spotifyCallback);

// Registers the Spotify login route
router.get('/login', spotifyLogin);

// Registers the Spotify logout route
router.post('/logout', logout);

// Returns the signed-in user's profile
router.get('/me', requireAuth, me);

export default router;