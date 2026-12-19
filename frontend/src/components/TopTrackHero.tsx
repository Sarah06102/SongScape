import type { Track } from '../types'

type TopTrackHeroProps = {
    track: Track
}

// Big banner for the #1 track in the selected time range
export default function TopTrackHero({ track }: TopTrackHeroProps) {
    return (
        <div className="mt-4 flex flex-col gap-5 rounded-2xl bg-linear-to-r from-[#43203E] to-[#87522F] p-5 sm:flex-row sm:items-center">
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
