// Sends browser to Spotify for login, handles callback, finds/creates user, starts Songscape session, and handles logout
import { spotifyCallback } from "../controllers/authController";
import { Router } from "express";

// Creates auth router
const router = Router();

// Registers Spotify callback route
router.get('/callback', spotifyCallback);

export default router;