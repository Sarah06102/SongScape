// Fetches a user's top tracks, top artists, recent plays
import { Router } from "express";
import { topArtists, topTracks } from "../controllers/statsController";

const router = Router();

// Returns one sample track to test dashboard connection
router.get('/top-tracks', topTracks);

// Returns the user's top artists
router.get('/top-artists', topArtists);

export default router;