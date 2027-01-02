// Fetches a user's top tracks, top artists, recent plays
import { Router } from "express";
import { currentlyPlaying, eras, history, lastPlayed, listeningClock, rotationShifts, savePlaylist, topArtists, topTracks } from "../controllers/statsController";
import { requireAuth } from "../middleware/requireAuth";

const router = Router();
router.use(requireAuth);

// Returns one sample track to test dashboard connection
router.get('/top-tracks', topTracks);

// Returns the user's top artists
router.get('/top-artists', topArtists);

// Returns the current track the user is playing on Spotify
router.get('/currently-playing', currentlyPlaying);

// Returns the user's last played track on Spotify
router.get('/last-played', lastPlayed);

// Returns new obsessions, all-time staples, and songs that fell off
router.get('/rotation-shifts', rotationShifts);

// Returns average release year, oldest and newest tracks, and songs per decade
router.get('/eras', eras);

// Returns your #1 track for each month from saved snapshots
router.get('/history', history);

// Returns when you listen, minutes per week, and your streak
router.get('/listening-clock', listeningClock);

// Saves a list (your rotation, new obsessions, staples, fell off) as a private Spotify playlist
router.post('/playlists', savePlaylist);

export default router;