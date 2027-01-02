import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import PageShell from '../components/PageShell'
import Skeleton from '../components/Skeleton'
import { PlayableCover, PlayableRow } from '../components/PlayableRow'
import type { TasteMatch } from '../types'

// What the score means in words
const describeScore = (score: number) =>
    score >= 80 ? 'Basically the same ears.'
        : score >= 60 ? 'Very similar taste.'
            : score >= 40 ? 'Plenty in common.'
                : score >= 20 ? 'Some overlap, lots to swap.'
                    : 'Totally different worlds.'

// Taste match with the friend who sent this link
export default function Match() {
    const { code = '' } = useParams()
    const navigate = useNavigate()
    const [match, setMatch] = useState<TasteMatch | null>(null)
    const [error, setError] = useState('')

    useEffect(() => {
        fetch(`/api/match/${encodeURIComponent(code)}`).then(async response => {
            if (response.status === 401) {
                // Comes back here after logging in
                sessionStorage.setItem('pendingMatch', code)
                navigate('/', { replace: true })
                return
            }
            const data = await response.json().catch(() => ({}))
            if (!response.ok) throw new Error(data.message ?? 'Could not compare your tastes.')
            setMatch(data)
        }).catch((caught: Error) => setError(caught.message))
    }, [code, navigate])

    return (
        <PageShell>
            <Link to="/dashboard" className="text-sm text-[#D8BDD3] hover:text-[#FFF2E3]">← Back to your dashboard</Link>

            {error && (
                <div className="mt-8 rounded-2xl border border-[#FFF2E3]/10 bg-white/5 p-6">
                    <h1 className="font-[Playfair] text-3xl font-bold">Taste match</h1>
                    <p role="alert" className="mt-2 text-[#D8BDD3]">{error}</p>
                </div>
            )}

            {!match && !error && (
                <div className="mt-8 space-y-4">
                    <Skeleton className="h-40" />
                    <Skeleton className="h-64" />
                </div>
            )}

            {match && (
                <>
                    <div className="mt-8 flex flex-col gap-6 rounded-2xl bg-linear-to-r from-[#43203E] to-[#6B3A2E] p-6 sm:flex-row sm:items-center">
                        <div className="grid size-36 shrink-0 place-items-center rounded-full border-4 border-[#E9A15B]">
                            <span className="font-[Playfair] text-5xl font-bold">{match.score}%</span>
                        </div>
                        <div>
                            <p className="text-sm text-[#D8BDD3]">You and {match.friendName}</p>
                            <h1 className="mt-1 font-[Playfair] text-4xl font-bold">{describeScore(match.score)}</h1>
                            <p className="mt-2 text-sm text-[#FFF2E3]/80">
                                {match.sharedArtistCount} shared {match.sharedArtistCount === 1 ? 'artist' : 'artists'} in your top 50s, over the last {match.rangeLabel}.
                            </p>
                        </div>
                    </div>

                    <div className="mt-8 grid grid-cols-1 gap-8 md:grid-cols-2">
                        <section>
                            <h2 className="font-[Playfair] text-2xl font-semibold">Artists you share</h2>
                            {match.sharedArtists.length === 0 ? (
                                <p className="mt-3 text-sm text-[#D8BDD3]">No shared artists yet. A perfect excuse to swap playlists.</p>
                            ) : (
                                <ul className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
                                    {match.sharedArtists.map(artist => (
                                        <li key={artist.id}>
                                            <Link to={`/artist/${artist.id}`} className="group block">
                                                <span className="block aspect-square overflow-hidden rounded-xl bg-[#4B2446]">
                                                    {artist.image && <img src={artist.image} alt="" className="size-full object-cover transition-transform duration-300 group-hover:scale-105" />}
                                                </span>
                                                <span className="mt-1.5 block truncate text-sm font-semibold">{artist.name}</span>
                                            </Link>
                                        </li>
                                    ))}
                                </ul>
                            )}
                        </section>

                        <section>
                            <h2 className="font-[Playfair] text-2xl font-semibold">Songs you both love</h2>
                            {match.sharedTracks.length === 0 ? (
                                <p className="mt-3 text-sm text-[#D8BDD3]">No songs in both of your top 50s.</p>
                            ) : (
                                <ol className="mt-3 space-y-1">
                                    {match.sharedTracks.map(track => (
                                        <li key={track.id}>
                                            <PlayableRow track={track} className="gap-3 py-1.5">
                                                <PlayableCover src={track.cover} className="size-10" />
                                                <div className="min-w-0">
                                                    <p className="truncate text-sm font-semibold">{track.title}</p>
                                                    <p className="truncate text-sm text-[#D8BDD3]">{track.artist}</p>
                                                </div>
                                            </PlayableRow>
                                        </li>
                                    ))}
                                </ol>
                            )}

                            <h2 className="mt-8 font-[Playfair] text-2xl font-semibold">{match.friendName}'s picks for you</h2>
                            <p className="mt-1 text-sm text-[#D8BDD3]">In their top 50, not in yours.</p>
                            <ol className="mt-3 space-y-1">
                                {match.theirPicks.map(track => (
                                    <li key={track.id}>
                                        <PlayableRow track={track} className="gap-3 py-1.5">
                                            <PlayableCover src={track.cover} className="size-10" />
                                            <div className="min-w-0">
                                                <p className="truncate text-sm font-semibold">{track.title}</p>
                                                <p className="truncate text-sm text-[#D8BDD3]">{track.artist}</p>
                                            </div>
                                        </PlayableRow>
                                    </li>
                                ))}
                            </ol>
                        </section>
                    </div>
                </>
            )}
        </PageShell>
    )
}
