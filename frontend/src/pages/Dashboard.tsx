import React from 'react'
import { HiMiniSignal } from 'react-icons/hi2'
import Navbar from '../components/Navbar'
import { useEffect, useState } from 'react'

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

const tracks = [
    { title: 'Come and See Me', artist: 'PARTYNEXTDOOR', cover: '/covers/pnd.jpeg' },
    { title: 'vampire', artist: 'Olivia Rodrigo', cover: '/covers/olivia.jpeg' },
    { title: 'This Old Dog', artist: 'Mac DeMarco', cover: '/covers/mac.jpeg' },
    { title: 'Passionfruit', artist: 'Drake', cover: '/covers/drake.jpeg' },
    { title: 'Good Days', artist: 'SZA', cover: '/covers/sza.jpeg' },
]

const artists = ['PARTYNEXTDOOR', 'Olivia Rodrigo', 'Mac DeMarco', 'SZA']
const topTrack = tracks[0]

// Maps each button label to its Spotify time range
const timeRanges = [
    { label: '4 weeks', value: 'short_term' },
    { label: '6 months', value: 'medium_term' },
    { label: '1 year', value: 'long_term' },
] as const

type TimeRange = (typeof timeRanges)[number]['value']

const Dashboard = () => {
    const [tracks, setTracks] = useState<{ id: string; title: string; artist: string; cover: string }[]>([])
    const [error, setError] = useState('');

    const [artists, setArtists] = useState<Artist[]>([]);
    const [artistsError, setArtistsError] = useState('');

    const [timeRange, setTimeRange] = useState<TimeRange>('short_term');

    const [nowPlaying, setNowPlaying] = useState<Track | null>(null);
    const [nowPlayingMessage, setNowPlayingMessage] = useState('Checking Spotify...');

    // Top tracks useEffect
    useEffect(() => {
        // Loads sample tracks from Express
        fetch(`/api/stats/top-tracks?time_range=${timeRange}`).then(response => {
            if (!response.ok) throw new Error('Could not load top tracks.')
                return response.json()
        }). then(data => setTracks(data)).catch(() => setError('Could not load top tracks.'))
    }, [timeRange]);

    // Top artists useEffect
    useEffect(() => {
        fetch(`/api/stats/top-artists?time_range=${timeRange}`).then(response => {
            if (!response.ok) throw new Error('Could not load top artists.')
            return response.json()
        }).then(data => setArtists(data)).catch(() => setArtistsError('Could not load top artists.'))
    }, [timeRange]);

    // Currently playing useEffect
    useEffect(() => {
        let active = true
        let timer: number | undefined

        const loadNowPlaying = async() => {
            try {
                const response = await fetch('/api/stats/currently-playing')
                if (!response.ok) throw new Error('Could not load playback.')

                const { track } = await response.json()
                if (!active) return

                setNowPlaying(track)
                setNowPlayingMessage('Nothing playing right now.')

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
    }, []);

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
                                    timeRange === value
                                        ? 'bg-[#FFF2E3] text-[#32152F]'
                                        : 'hover:bg-white/10'
                                }`}
                            >
                                {label}
                            </button>
                        ))}
                    </div>
                </div>
                {/* Currently playing */}
                <div className="mt-4 flex flex-wrap items-center gap-3 rounded-xl border border-[#FFF2E3]/20 bg-white/5 px-4 py-2">
                    {nowPlaying?.cover && (
                        <img src={nowPlaying.cover} alt="" className="size-10 rounded-md object-cover" />
                    )}
                    
                    <HiMiniSignal aria-hidden="true" className="text-[#D8BDD3]" />
                    <span className="text-sm text-[#D8BDD3]">Now playing</span>
                    {nowPlaying ? (
                        <>
                            <span className="font-semibold">{nowPlaying.title}</span>
                            <span className="text-sm text-[#D8BDD3]">{nowPlaying.artist}</span>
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