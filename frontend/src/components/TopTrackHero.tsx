import type { Track } from '../types'
import { useCoverColor } from '../hooks/useCoverColor'

type TopTrackHeroProps = {
    track: Track
}

// Big banner for the #1 track in the selected time range
export default function TopTrackHero({ track }: TopTrackHeroProps) {
    // Fades the banner from purple into the cover's own color
    const coverColor = useCoverColor(track.cover) ?? '#87522F'

    return (
        <div
            className="flex flex-col gap-5 rounded-2xl p-5 sm:flex-row sm:items-center"
            style={{ backgroundImage: `linear-gradient(to right, #43203E, color-mix(in srgb, ${coverColor} 70%, #43203E))` }}
        >
            <img src={track.cover} alt="" className="size-28 shrink-0 rounded-xl object-cover sm:size-40" />

            <div>
                <p className="text-sm text-[#D8BDD3]">Top track</p>
                <h2 className="mt-1 font-[Playfair] text-3xl font-bold sm:text-5xl">
                    {track.title}
                </h2>
                <p className="mt-2 text-[#FFF2E3]/80">{track.artist}</p>
            </div>
        </div>
    )
}
