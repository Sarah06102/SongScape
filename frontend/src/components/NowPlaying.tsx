import { useEffect, useState } from 'react'
import type { Track } from '../types'

type NowPlayingProps = {
    nowPlaying: Track | null
    lastPlayed: (Track & { playedAt: string }) | null
    message: string
}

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

// Shows the current track, or the last played track when nothing is playing
export default function NowPlaying({ nowPlaying, lastPlayed, message }: NowPlayingProps) {
    const [, refreshPlayedTime] = useState(0)

    // Updates the Last played timestamp every minute
    useEffect(() => {
        if (!lastPlayed) return

        const timer = window.setInterval(() => refreshPlayedTime(count => count + 1), 60_000)
        return () => window.clearInterval(timer)
    }, [lastPlayed])

    const track = nowPlaying ?? lastPlayed
    const isPlaying = Boolean(nowPlaying)

    return (
        <section className="flex items-center gap-6 rounded-2xl border border-[#FFF2E3]/15 bg-white/5 p-6 lg:col-start-2">
            {/* Turntable: the record spins while music plays, and the tonearm lifts when it stops */}
            <div aria-hidden="true" className="relative aspect-square w-28 shrink-0 sm:w-32">
                <div className={`vinyl-disc relative size-full rounded-full shadow-[0_10px_30px_rgba(0,0,0,0.5)] ${isPlaying ? '' : 'is-paused'}`}>
                    {track?.cover ? (
                        // Re-mounts on each new song so the label fades in
                        <img key={track.id} src={track.cover} alt="" className="cover-fade absolute inset-[33%] size-[34%] rounded-full object-cover" />
                    ) : (
                        <span className="absolute inset-[33%] rounded-full bg-[#4B2446]" />
                    )}
                    <span className="absolute inset-[48.5%] rounded-full bg-[#1a0d18]" />
                </div>
                {/* Light reflection that stays still while the grooves spin */}
                <span className="vinyl-sheen absolute inset-0 rounded-full" />

                <svg viewBox="0 0 100 100" className="pointer-events-none absolute inset-0 overflow-visible">
                    <g className={`tonearm-dash ${isPlaying ? '' : 'is-lifted'}`}>
                        <rect x="100" y="-9" width="6" height="8" rx="1.5" fill="#B9A9B6" transform="rotate(20 103 -5)" />
                        <path d="M98 4 L90 36 L85 50" fill="none" stroke="#E9DCE6" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                        <rect x="82.5" y="48" width="5" height="8" rx="1" fill="#E9DCE6" transform="rotate(18 85 52)" />
                    </g>
                    <circle cx="98" cy="4" r="5.5" fill="#2A1427" stroke="#E9DCE6" strokeWidth="1" />
                    <circle cx="98" cy="4" r="2" fill="#E9DCE6" />
                </svg>
            </div>

            <div className="min-w-0">
                <p className="flex items-center gap-2 text-sm text-[#D8BDD3]">
                    {/* Animates the bars while a track is playing */}
                    {isPlaying && (
                        <span aria-hidden="true" className="playback-bars">
                            <span />
                            <span />
                            <span />
                        </span>
                    )}
                    {isPlaying ? 'Now playing' : lastPlayed ? 'Last played' : 'Spotify'}
                </p>

                {track ? (
                    <>
                        <h2 className="mt-1 line-clamp-2 font-[Playfair] text-2xl font-bold" title={track.title}>
                            {track.title}
                        </h2>
                        <p className="mt-1 truncate text-[#D8BDD3]">{track.artist}</p>
                        {!nowPlaying && lastPlayed && (
                            <time dateTime={lastPlayed.playedAt} className="mt-1 block text-sm text-[#D8BDD3]/70">
                                {formatPlayedAgo(lastPlayed.playedAt)}
                            </time>
                        )}
                    </>
                ) : (
                    <p className="mt-1 text-[#D8BDD3]">{message}</p>
                )}
            </div>
        </section>
    )
}
