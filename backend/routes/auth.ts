// Sends browser to Spotify for login, handles callback, finds/creates user, starts Songscape session, and handles logout
import { spotifyCallback, spotifyLogin } from "../controllers/authController";
import { Router } from "express";

// Creates auth router
const router = Router();

// Registers Spotify callback route
router.get('/callback', spotifyCallback);

// Registers the Spotify login route
router.get('/login', spotifyLogin);

export default router;