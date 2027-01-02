# SongScape

SongScape is a Spotify stats dashboard. On top of your top tracks and artists, it saves your listening over time, so it can show how your ranks move, when you listen most, and your #1 song each month.

**Live:** [song-scape.vercel.app](https://song-scape.vercel.app)

> **Access is invite-only.** The Spotify app is in development mode, which limits logins to accounts added to its allowlist.

## Features

- **Top tracks and artists:** for 4 weeks, 6 months or 1 year
- **Now playing:** a spinning turntable with the song's cover on the record
- **Rank movement:** ▲ / ▼ / NEW badges from daily snapshots
- **Listening clock:** a day-by-hour heatmap, minutes per week and your streak
- **Rotation shifts:** new obsessions, all-time staples and songs that fell off
- **Era stats:** the average release year and songs per decade
- **Monthly #1s:** your top song for each month
- **Share card:** a downloadable story-sized image of your rotation
- **Click to play:** any track opens Spotify's embedded player

## Tech stack

- **Frontend:** React, TypeScript, Vite, Tailwind CSS
- **Backend:** Node.js, Express, TypeScript
- **Database:** PostgreSQL (Neon)
- **Hosting:** Vercel (frontend), Render (backend), cron-job.org (scheduled sync)

## How it works

- **Login** uses Spotify OAuth. Tokens refresh automatically, and sessions are stored in Postgres.
- **History:** Spotify only returns your last 50 plays and your current rankings, so SongScape saves both. It takes a daily snapshot of your top 50 and syncs your recent plays every 14 minutes, skipping ones already saved.
- **Background sync:** a scheduled job calls a secret-protected endpoint. Refresh tokens are stored encrypted (AES-256-GCM), so plays sync even when the dashboard isn't open.
- **One domain:** Vercel forwards `/api` requests to the backend, so the login cookie stays first-party and works in every browser.

## Running locally

You need Node.js 22+, PostgreSQL and a [Spotify app](https://developer.spotify.com/dashboard) with this redirect URI:

```
http://127.0.0.1:3001/api/auth/callback
```

Then:

```
createdb songscape
cp backend/.env.example backend/.env    # fill in the values
npm install && npm install --prefix backend && npm install --prefix frontend
npm run dev
```

This opens http://127.0.0.1:5173. Database tables are created automatically on first start.
