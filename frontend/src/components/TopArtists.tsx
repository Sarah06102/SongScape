import type { Artist } from '../types'

type TopArtistsProps = {
    artists: Artist[]
    error: string
}

// Grid of top artist tiles
export default function TopArtists({ artists, error }: TopArtistsProps) {
    return (
        <section>
            <h2 className="font-[Playfair] text-3xl font-bold">Top artists</h2>
            {error && <p role="alert">{error}</p>}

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
    )
}
