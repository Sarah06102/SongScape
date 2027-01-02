import { Link } from 'react-router-dom'
import type { Artist } from '../types'
import MovementBadge from './MovementBadge'
import Skeleton from './Skeleton'

type TopArtistsProps = {
    artists: Artist[]
    error: string
    loading?: boolean
}

// Grid of top artist tiles
export default function TopArtists({ artists, error, loading = false }: TopArtistsProps) {
    return (
        <section>
            <h2 className="font-[Playfair] text-2xl font-semibold">Top artists</h2>
            {error && <p role="alert">{error}</p>}

            {artists.length === 0 && loading && (
                <div className="mt-3 grid grid-cols-2 gap-3">
                    {Array.from({ length: 4 }, (_, i) => <Skeleton key={i} className="aspect-[2/1] rounded-xl" />)}
                </div>
            )}

            <ul className={`mt-3 grid grid-cols-2 gap-3 transition-opacity ${loading ? 'opacity-50' : ''}`}>
                {artists.map((artist, index) => (
                    <li key={artist.id}>
                        {/* Opens the artist's page */}
                        <Link
                            to={`/artist/${artist.id}`}
                            className="group relative flex aspect-[2/1] items-end gap-2 overflow-hidden rounded-xl bg-[#4B2446] p-3 outline-offset-2"
                        >
                            {artist.image && (
                                <>
                                    <img src={artist.image} alt="" className="absolute inset-0 size-full object-cover transition-transform duration-500 group-hover:scale-105" />
                                    <div className="absolute inset-0 bg-linear-to-t from-black/75 to-transparent" />
                                </>
                            )}
                            <span className="relative text-sm text-[#D8BDD3]">{index + 1}</span>
                            <span className="relative truncate font-semibold">{artist.name}</span>
                            <MovementBadge movement={artist.movement} className="relative ml-auto shrink-0 rounded-full bg-black/50 px-2 py-0.5" />
                        </Link>
                    </li>
                ))}
            </ul>
        </section>
    )
}
