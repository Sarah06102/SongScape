import React from 'react'
import { HiMiniSignal } from 'react-icons/hi2'
import Navbar from '../components/Navbar'
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'

type Track = {
    id: string
    title: string
    artist: string
    cover: string
}

type Artist = {
    id: string
    name: string
    image: string | null
}

// Maps each button label to its Spotify time range
const timeRanges = [
    { label: '4 weeks', value: 'short_term' },
    { label: '6 months', value: 'medium_term' },
    { label: '1 year', value: 'long_term' },
] as const

type TimeRange = (typeof timeRanges)[number]['value']

const formatPlayedAgo = (playedAt: string) => {
    const minutes = Math.floor((Date.now() - Date.parse(playedAt)) / 60_000)

    if (!Number.isFinite(minutes)) return ''
    if (minutes < 1) return 'just now'
    if (minutes < 60) return `${minutes} min${minutes === 1 ? '' : 's'} ago`

    const hours = Math.floor(minutes / 60)
    if (hours < 24) return `${hours} hr${hours === 1 ? '' : 's'} ago`

    const days = Math.floor(hours / 24)
    return `${days} day${days === 1 ? '' : 's'} ago`
}

const Dashboard = () => {
    const [tracks, setTracks] = useState<{ id: string; title: string; artist: string; cover: string }[]>([])
    const [error, setError] = useState('');

    const [artists, setArtists] = useState<Artist[]>([]);
    const [artistsError, setArtistsError] = useState('');

    const [timeRange, setTimeRange] = useState<TimeRange>('short_term');

    const [nowPlaying, setNowPlaying] = useState<Track | null>(null);
    const [nowPlayingMessage, setNowPlayingMessage] = useState('Checking Spotify...');

    const [lastPlayed, setLastPlayed] = useState<(Track & { playedAt: string }) | null>(null);

    const [, refreshPlayedTime] = useState(0);

    const navigate = useNavigate()

    // Top tracks useEffect
    useEffect(() => {
        // Loads sample tracks from Express
        fetch(`/api/stats/top-tracks?time_range=${timeRange}`).then(response => {
            if (response.status === 401) {
                navigate('/', { replace: true })
                return
            }

            if (!response.ok) throw new Error('Could not load top tracks.')
                return response.json()
        }).then(data => { if (data) setTracks(data) }).catch(() => setError('Could not load top tracks.'))
    }, [timeRange, navigate]);

    // Top artists useEffect
    useEffect(() => {
        fetch(`/api/stats/top-artists?time_range=${timeRange}`).then(response => {
            if (response.status === 401) {
                navigate('/', { replace: true })
                return
            }
            if (!response.ok) throw new Error('Could not load top artists.')
            return response.json()
        }).then(data => { if (data) setArtists(data) }).catch(() => setArtistsError('Could not load top artists.'))
    }, [timeRange, navigate]);

    // Currently playing useEffect
    useEffect(() => {
        let active = true
        let timer: number | undefined
        let checkedIdleHistory = false
        let lastObservedTrack: Track | null = null

        const loadNowPlaying = async() => {
            try {
                const response = await fetch('/api/stats/currently-playing')
                if (response.status === 401) {
                    navigate('/', { replace: true })
                    return
                }
                if (!response.ok) throw new Error('Could not load playback.')

                const { track } = await response.json()
                if (!active) return

                setNowPlaying(track)
                setNowPlayingMessage('Nothing playing right now.')

                // Fetches listening history once playback is idle
                if (track) {
                    lastObservedTrack = track
                    checkedIdleHistory = false
                    setLastPlayed(null)
                } else if (!checkedIdleHistory) {
                    checkedIdleHistory = true

                    if (lastObservedTrack) {
                        setLastPlayed({
                            ...lastObservedTrack,
                            playedAt: new Date().toISOString(),
                        })
                    } else {
                        try {
                            const historyResponse = await fetch('/api/stats/last-played')
                            if (historyResponse.ok) {
                                const history = await historyResponse.json()
                                if (active) setLastPlayed(history.track)
                            }
                        } catch {
                            // Keeps checking current playback if history request fails
                        }
                    }
                }
                if (!active) return

                // Schedules next check after current request finishes
                timer = window.setTimeout(loadNowPlaying, 3_000)
            } catch {
                if (!active) return

                // Stops polling after an error to avoid repeated requests
                setNowPlaying(null)
                setNowPlayingMessage('Could not load playback. Refresh to try again.')
            }
        }

        void loadNowPlaying()

        // Stops polling when you leave dashboard
        return() => {
            active = false
            window.clearTimeout(timer)
        }
    }, [navigate]);

    // Updates the Last played timestamp every minute
    useEffect(() => {
        if (!lastPlayed) return
    
        const timer = window.setInterval(() => refreshPlayedTime(count => count + 1), 60_000)
        return () => window.clearInterval(timer)
    }, [lastPlayed])

    const topTrack = tracks[0]
    
    return (
        <main className="min-h-dvh bg-[#32152F] p-8 text-[#FFF2E3]">
            <Navbar variant="dashboard" />
            <section>
                {/* Header text + tabs */}
                <div className="flex flex-wrap items-center justify-between gap-4">
                    <h1 className="font-[Playfair] text-4xl font-bold">Your Rotation</h1>
                    <div className="inline-flex divide-x divide-[#FFF2E3]/25 overflow-hidden rounded-xl border border-[#FFF2E3]/25">
                        {timeRanges.map(({ label, value }) => (
                            <button
                                key={value}
                                type="button"
                                onClick={() => setTimeRange(value)}
                                aria-pressed={timeRange === value}
                                className={`cursor-pointer px-4 py-2 text-sm transition-colors duration-200 ${
                                    timeRange === value ? 'bg-[#FFF2E3] text-[#32152F]' : 'hover:bg-white/10'
                                }`}>
                                {label}
                            </button>
                        ))}
                    </div>
                </div>
                
                {/* Currently playing */}
                <div className="mt-4 flex flex-wrap items-center gap-3 rounded-xl border border-[#FFF2E3]/20 bg-white/5 px-4 py-2">
                    {(nowPlaying ?? lastPlayed)?.cover && (
                        <img src={(nowPlaying ?? lastPlayed)?.cover} alt="" className="size-10 rounded-md object-cover" />
                    )}
                    {/* Animates the bars while a track is playing */}
                    {nowPlaying && (
                        <span aria-hidden="true" className="playback-bars text-[#D8BDD3]">
                            <span />
                            <span />
                            <span />
                        </span>
                    )}
                    <span className="text-sm text-[#D8BDD3]">{nowPlaying ? 'Now playing' : lastPlayed ? 'Last played' : 'Spotify'}</span>
                    {nowPlaying || lastPlayed ? (
                        <>
                            <span className="font-semibold">{(nowPlaying ?? lastPlayed)?.title}</span>
                            <span className="text-sm text-[#D8BDD3]">{(nowPlaying ?? lastPlayed)?.artist}</span>
                            {!nowPlaying && lastPlayed && (
                                <time dateTime={lastPlayed.playedAt} className="text-sm text-[#D8BDD3]">
                                    {formatPlayedAgo(lastPlayed.playedAt)}
                                </time>
                            )}
                        </>
                    ) : (
                        <span className="text-sm text-[#D8BDD3]">{nowPlayingMessage}</span>
                    )}
                </div>

                {/* Top track */}
                {topTrack && (
                    <div className="mt-4 flex flex-col gap-5 rounded-2xl bg-linear-to-r from-[#43203E] to-[#87522F] p-5 sm:flex-row sm:items-center">
                        <img src={topTrack.cover} alt="" className="size-28 rounded-xl object-cover sm:size-40" />

                        <div>
                            <p className="text-sm text-[#D8BDD3]">Top track</p>
                            <h2 className="mt-1 font-[Playfair] text-3xl font-bold sm:text-5xl">
                                {topTrack.title}
                            </h2>
                            <p className="mt-2 text-[#FFF2E3]/80">{topTrack.artist}</p>
                        </div>
                    </div>
                )}
                <div className="mt-6 grid gap-8 border-t border-white/20 pt-5 md:grid-cols-2">
                    {/* Ranked tracks */}
                    <section>
                        <h2 className="font-[Playfair] text-3xl font-bold">Top tracks</h2>

                        <ol className="mt-3 divide-y divide-white/15">
                            {tracks.map((track, index) => (
                                <li key={track.title} className="flex items-center gap-4 py-3">
                                    <span className="w-5 text-sm text-[#D8BDD3]">{index + 1}</span>
                                    <img src={track.cover} alt="" className="size-12 rounded-md object-cover" />
                                    <div>
                                        <p className="font-semibold">{track.title}</p>
                                        <p className="text-sm text-[#D8BDD3]">{track.artist}</p>
                                    </div>
                                </li>
                            ))}
                        </ol>
                    </section>

                    {/* Top artist tiles */}
                    <section>
                        <h2 className="font-[Playfair] text-3xl font-bold">Top artists</h2>
                        {artistsError && <p role="alert">{artistsError}</p>}
                        
                        <ul className="mt-3 grid grid-cols-2 gap-3">
                            {artists.map(artist => (
                                <li key={artist.id} className="relative flex aspect-[3/2] items-end rounded-xl bg-[#4B2446] p-4 font-semibold">
                                    {artist.image && (
                                        <>
                                            <img src={artist.image} alt="" className="absolute inset-0 size-full object-cover" />
                                            <div className="absolute inset-0 bg-linear-to-t from-black/75 to-transparent" />
                                        </>
                                    )}
                                    <span className="relative font-semibold">{artist.name}</span>
                                </li>
                            ))}
                        </ul>
                    </section>
                </div>
            </section>
        </main>
    ) 
}

export default Dashboard