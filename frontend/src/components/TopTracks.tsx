import type { Track } from '../types'

type TopTracksProps = {
    tracks: Track[]
    error: string
}

// Ranked list of top tracks
export default function TopTracks({ tracks, error }: TopTracksProps) {
    return (
        <section>
            <h2 className="font-[Playfair] text-3xl font-bold">Top tracks</h2>
            {error && <p role="alert">{error}</p>}

            <ol className="mt-3 divide-y divide-white/15">
                {tracks.map((track, index) => (
                    <li key={track.id} className="flex items-center gap-4 py-3">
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
    )
}
