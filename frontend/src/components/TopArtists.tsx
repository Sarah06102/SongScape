import type { Artist } from '../types'
import MovementBadge from './MovementBadge'

type TopArtistsProps = {
    artists: Artist[]
    error: string
}

// Grid of top artist tiles
export default function TopArtists({ artists, error }: TopArtistsProps) {
    return (
        <section>
            <h2 className="font-[Playfair] text-2xl font-semibold">Top artists</h2>
            {error && <p role="alert">{error}</p>}

            <ul className="mt-3 grid grid-cols-2 gap-3">
                {artists.map((artist, index) => (
                    <li key={artist.id} className="relative flex aspect-[2/1] items-end gap-2 overflow-hidden rounded-xl bg-[#4B2446] p-3">
                        {artist.image && (
                            <>
                                <img src={artist.image} alt="" className="absolute inset-0 size-full object-cover" />
                                <div className="absolute inset-0 bg-linear-to-t from-black/75 to-transparent" />
                            </>
                        )}
                        <span className="relative text-sm text-[#D8BDD3]">{index + 1}</span>
                        <span className="relative truncate font-semibold">{artist.name}</span>
                        <MovementBadge movement={artist.movement} className="relative ml-auto shrink-0 rounded-full bg-black/50 px-2 py-0.5" />
                    </li>
                ))}
            </ul>
        </section>
    )
}
