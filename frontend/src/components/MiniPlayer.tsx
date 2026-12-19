import { IoClose } from 'react-icons/io5'
import type { Track } from '../types'

type MiniPlayerProps = {
    track: Track
    onClose: () => void
}

// Spotify's embedded player, docked at the bottom of the screen
export default function MiniPlayer({ track, onClose }: MiniPlayerProps) {
    return (
        <div className="fixed inset-x-4 bottom-4 z-40 sm:left-auto sm:w-[26rem]">
            <div className="relative rounded-2xl bg-[#1a0d18] p-2 shadow-[0_20px_50px_rgba(0,0,0,0.6)] ring-1 ring-[#FFF2E3]/15">
                <button
                    type="button"
                    onClick={onClose}
                    aria-label="Close player"
                    className="absolute -top-3 -right-3 z-10 grid size-8 cursor-pointer place-items-center rounded-full bg-[#FFF2E3] text-[#32152F] shadow-lg hover:bg-amber-50"
                >
                    <IoClose className="size-5" />
                </button>
                {/* key reloads the player when a different track is picked */}
                <iframe
                    key={track.id}
                    title={`Spotify player: ${track.title} by ${track.artist}`}
                    src={`https://open.spotify.com/embed/track/${track.id}?utm_source=generator&theme=0`}
                    height="152"
                    allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
                    loading="lazy"
                    className="block w-full rounded-xl border-0"
                />
            </div>
        </div>
    )
}
