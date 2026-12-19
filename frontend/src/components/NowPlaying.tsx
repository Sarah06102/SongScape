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

    return (
        <div className="mt-4 flex flex-wrap items-center gap-3 rounded-xl border border-[#FFF2E3]/20 bg-white/5 px-4 py-2">
            {track?.cover && (
                <img src={track.cover} alt="" className="size-10 shrink-0 rounded-md object-cover" />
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
            {track ? (
                <>
                    <span className="font-semibold">{track.title}</span>
                    <span className="text-sm text-[#D8BDD3]">{track.artist}</span>
                    {!nowPlaying && lastPlayed && (
                        <time dateTime={lastPlayed.playedAt} className="text-sm text-[#D8BDD3]">
                            {formatPlayedAgo(lastPlayed.playedAt)}
                        </time>
                    )}
                </>
            ) : (
                <span className="text-sm text-[#D8BDD3]">{message}</span>
            )}
        </div>
    )
}
