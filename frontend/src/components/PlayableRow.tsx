import type { ReactNode } from 'react'
import { FaPlay } from 'react-icons/fa6'
import { usePlayer } from '../context/player'
import type { Track } from '../types'

type PlayableRowProps = {
    track: Track
    className?: string
    children: ReactNode
}

// Makes a track row clickable: clicking opens it in the mini player
export function PlayableRow({ track, className = '', children }: PlayableRowProps) {
    const { current, play } = usePlayer()
    const isCurrent = current?.id === track.id

    return (
        <button
            type="button"
            onClick={() => play(track)}
            aria-label={`Play ${track.title} by ${track.artist}`}
            aria-pressed={isCurrent}
            className={`group -mx-2 flex w-[calc(100%+1rem)] cursor-pointer items-center rounded-lg px-2 text-left transition-colors duration-200 hover:bg-white/5 ${isCurrent ? 'bg-white/10' : ''} ${className}`}
        >
            {children}
        </button>
    )
}

type PlayableCoverProps = {
    src: string
    className: string
}

// Album cover that shows a play icon when its row is hovered
export function PlayableCover({ src, className }: PlayableCoverProps) {
    return (
        <span className={`relative shrink-0 overflow-hidden rounded-md ${className}`}>
            <img src={src} alt="" className="size-full object-cover" />
            <span aria-hidden="true" className="absolute inset-0 grid place-items-center bg-black/50 opacity-0 transition-opacity duration-200 group-hover:opacity-100 group-focus-visible:opacity-100">
                <FaPlay className="size-3.5 text-[#FFF2E3]" />
            </span>
        </span>
    )
}
