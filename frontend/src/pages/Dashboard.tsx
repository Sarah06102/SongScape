import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import Navbar from '../components/Navbar'
import NowPlaying from '../components/NowPlaying'
import TimeRangePicker from '../components/TimeRangePicker'
import ShareCard from '../components/ShareCard'
import SavePlaylistButton from '../components/SavePlaylistButton'
import { timeRanges, type TimeRange } from '../timeRanges'
import TopArtists from '../components/TopArtists'
import TopTrackHero from '../components/TopTrackHero'
import TopTracks from '../components/TopTracks'
import RotationShifts from '../components/RotationShifts'
import EraStats from '../components/EraStats'
import MonthlyNumberOnes from '../components/MonthlyNumberOnes'
import ListeningClock from '../components/ListeningClock'
import MiniPlayer from '../components/MiniPlayer'
import RecentlyPlayed from '../components/RecentlyPlayed'
import MostPlayed from '../components/MostPlayed'
import TasteMatchInvite from '../components/TasteMatchInvite'
import Skeleton from '../components/Skeleton'
import { PlayerContext } from '../context/player'
import type { Artist, Eras, ListeningClock as Clock, MonthlyNumberOne, PlayCounts, RecentPlay, RotationShifts as Shifts, Track } from '../types'
import { useCoverColor } from '../hooks/useCoverColor'

const Dashboard = () => {
    const [tracks, setTracks] = useState<Track[]>([])
    const [tracksError, setTracksError] = useState('');

    // Which time range the shown tracks and artists are for, so a range switch shows as loading
    const [tracksRange, setTracksRange] = useState<TimeRange | null>(null)
    const [artistsRange, setArtistsRange] = useState<TimeRange | null>(null)

    const [recentPlays, setRecentPlays] = useState<RecentPlay[] | null>(null)
    const [recentError, setRecentError] = useState('')
    const [playCounts, setPlayCounts] = useState<PlayCounts | null>(null)
    const [playCountsError, setPlayCountsError] = useState('')

    // Whether snapshots are being saved, and the date ranks are compared against
    const [rankTracking, setRankTracking] = useState<{ tracking: boolean; comparedTo: string | null }>({ tracking: false, comparedTo: null })
    const [monthlyNumberOnes, setMonthlyNumberOnes] = useState<MonthlyNumberOne[]>([])

    const [clock, setClock] = useState<Clock | null>(null)
    const [clockError, setClockError] = useState('')

    const [artists, setArtists] = useState<Artist[]>([]);
    const [artistsError, setArtistsError] = useState('');

    const [timeRange, setTimeRange] = useState<TimeRange>('short_term');

    const [nowPlaying, setNowPlaying] = useState<Track | null>(null);
    const [nowPlayingMessage, setNowPlayingMessage] = useState('Checking Spotify...');

    const [lastPlayed, setLastPlayed] = useState<(Track & { playedAt: string }) | null>(null);
    
    const [avatarUrl, setAvatarUrl] = useState<string | null>(null)

    const [shifts, setShifts] = useState<Shifts | null>(null)
    const [shiftsError, setShiftsError] = useState('')

    // Track open in the mini player
    const [playing, setPlaying] = useState<Track | null>(null)
    const player = useMemo(() => ({ current: playing, play: setPlaying }), [playing])

    const [eras, setEras] = useState<Eras | null>(null)
    const [erasError, setErasError] = useState('')

    const navigate = useNavigate();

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
        }).then(data => {
            if (!data) return
            setTracks(data.items)
            setTracksRange(timeRange)
            setRankTracking({ tracking: data.tracking, comparedTo: data.comparedTo })
        }).catch(() => setTracksError('Could not load top tracks.'))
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
        }).then(data => {
            if (!data) return
            setArtists(data.items)
            setArtistsRange(timeRange)
        }).catch(() => setArtistsError('Could not load top artists.'))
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

    // Opens a taste match link that was clicked before logging in
    useEffect(() => {
        const pendingMatch = sessionStorage.getItem('pendingMatch')
        if (pendingMatch) {
            sessionStorage.removeItem('pendingMatch')
            navigate(`/match/${pendingMatch}`)
        }
    }, [navigate])

    // Recently played, then play counts (recent saves the newest plays first, so counts include them)
    useEffect(() => {
        let active = true
        const load = async () => {
            try {
                const response = await fetch('/api/stats/recent')
                if (response.status === 401) {
                    navigate('/', { replace: true })
                    return
                }
                if (!response.ok) throw new Error()
                const data = await response.json()
                if (active) setRecentPlays(data.plays)
            } catch {
                if (active) setRecentError('Could not load your recent plays.')
            }

            try {
                const response = await fetch('/api/stats/play-counts')
                if (!response.ok) throw new Error()
                const data = await response.json()
                if (active) setPlayCounts(data)
            } catch {
                if (active) setPlayCountsError('Could not count your plays.')
            }
        }
        void load()
        return () => { active = false }
    }, [navigate])

    // Profile useEffect
    useEffect(() => {
        fetch('/api/auth/me').then(response => {
            if (response.status === 401) {
                navigate('/', { replace: true })
                return
            }
            if (!response.ok) return
            return response.json()
        }).then(data => { if (data) setAvatarUrl(data.avatar) }).catch(() => {})
    }, [navigate])

    // Eras useEffect (follows the selected time range)
    useEffect(() => {
        fetch(`/api/stats/eras?time_range=${timeRange}`).then(response => {
            if (response.status === 401) {
                navigate('/', { replace: true })
                return
            }
            if (!response.ok) throw new Error('Could not load eras.')
            return response.json()
        }).then(data => { if (data) setEras(data) }).catch(() => setErasError('Could not work out your eras.'))
    }, [timeRange, navigate])

    // Listening clock useEffect (sends the browser's time zone so hours match your clock)
    useEffect(() => {
        const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone
        fetch(`/api/stats/listening-clock?tz=${encodeURIComponent(timeZone)}`).then(response => {
            if (response.status === 401) {
                navigate('/', { replace: true })
                return
            }
            if (!response.ok) throw new Error('Could not load listening clock.')
            return response.json()
        }).then(data => { if (data) setClock(data) }).catch(() => setClockError('Could not load your listening clock.'))
    }, [navigate])

    // Monthly #1s useEffect (from saved snapshots, so it loads once)
    useEffect(() => {
        fetch('/api/stats/history').then(response => {
            if (response.status === 401) {
                navigate('/', { replace: true })
                return
            }
            if (!response.ok) return
            return response.json()
        }).then(data => { if (data) setMonthlyNumberOnes(data.months) }).catch(() => {})
    }, [navigate])

    // Rotation shifts useEffect (compares all three ranges, so it loads once)
    useEffect(() => {
        fetch('/api/stats/rotation-shifts').then(response => {
            if (response.status === 401) {
                navigate('/', { replace: true })
                return
            }
            if (!response.ok) throw new Error('Could not compare your listening.')
            return response.json()
        }).then(data => { if (data) setShifts(data) }).catch(() => setShiftsError('Could not compare your listening over time.'))
    }, [navigate])

    const topTrack = tracks[0]
    const rangeLabel = timeRanges.find(range => range.value === timeRange)?.label ?? ''

    // Explains what the ▲/▼ badges compare against
    const rankNote = !rankTracking.tracking
        ? ''
        : rankTracking.comparedTo
            ? `Rank changes since ${new Date(`${rankTracking.comparedTo}T00:00`).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}`
            : 'Tracking started today. Check back tomorrow to see your ranks move.'

    // Tints the page with the cover of what's playing, or the top track when nothing is
    const glowColor = useCoverColor((nowPlaying ?? lastPlayed)?.cover ?? topTrack?.cover) ?? '#5C2750'
    
    return (
        <PlayerContext.Provider value={player}>
            {/* Extra bottom space when the player is open so it doesn't cover the last section */}
            <main className={`relative isolate min-h-dvh overflow-hidden bg-[#32152F] text-[#FFF2E3] ${playing ? 'pb-52' : 'pb-12'}`}>
                {/* Soft glow behind the page that fades to the current song's colors */}
                <span
                    aria-hidden="true"
                    className="glow-breathe pointer-events-none absolute -top-40 left-1/2 -z-10 h-[36rem] w-[60rem] max-w-[140%] -translate-x-1/2 rounded-full opacity-35 blur-[120px] motion-safe:transition-colors motion-safe:duration-[1500ms]"
                    style={{ backgroundColor: glowColor }}
                />
                <Navbar variant="dashboard" avatarUrl={avatarUrl ?? undefined} />
                <section className="px-6 pt-8 sm:px-12">
                    {/* Header text + tabs */}
                    <div className="flex flex-wrap items-center justify-between gap-4">
                        <div>
                            <h1 className="font-[Playfair] text-4xl font-bold">Your Rotation</h1>
                            {rankNote && <p className="mt-1 text-sm text-[#D8BDD3]">{rankNote}</p>}
                        </div>
                        <div className="flex flex-wrap items-center gap-3">
                            <SavePlaylistButton source="rotation" timeRange={timeRange} disabled={tracks.length === 0} />
                            <ShareCard
                                tracks={tracks}
                                artists={artists}
                                rangeLabel={rangeLabel}
                            />
                            <TimeRangePicker value={timeRange} onChange={setTimeRange} />
                        </div>
                    </div>

                    {/* Top track beside the turntable on wide screens, stacked on small ones */}
                    <div className="mt-6 grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
                        {topTrack ? <TopTrackHero track={topTrack} /> : !tracksError && <Skeleton className="min-h-52 rounded-2xl" />}
                        <NowPlaying nowPlaying={nowPlaying} lastPlayed={lastPlayed} message={nowPlayingMessage} />
                    </div>

                    <div className="mt-6 grid grid-cols-1 gap-8 border-t border-white/20 pt-5 md:grid-cols-2">
                        {/* The hero already shows #1, so the list starts at #2 */}
                        <TopTracks tracks={tracks.slice(1)} startRank={2} error={tracksError} loading={tracksRange !== timeRange} />
                        <TopArtists artists={artists} error={artistsError} loading={artistsRange !== timeRange} />
                    </div>

                    {/* Built from plays SongScape saves, so these follow real listening rather than Spotify's rankings */}
                    <div className="mt-10 grid grid-cols-1 gap-8 border-t border-white/20 pt-6 md:grid-cols-2">
                        <RecentlyPlayed plays={recentPlays} error={recentError} />
                        <MostPlayed counts={playCounts} error={playCountsError} />
                    </div>

                    <EraStats eras={eras} rangeLabel={rangeLabel} error={erasError} />

                    <RotationShifts shifts={shifts} error={shiftsError} />

                    <ListeningClock clock={clock} error={clockError} />

                    <MonthlyNumberOnes months={monthlyNumberOnes} />

                    <TasteMatchInvite />
                </section>
            </main>
            {playing && <MiniPlayer track={playing} onClose={() => setPlaying(null)} />}
        </PlayerContext.Provider>
    )
}

export default Dashboard
