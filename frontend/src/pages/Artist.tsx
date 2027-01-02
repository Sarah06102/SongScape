import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import PageShell from '../components/PageShell'
import Skeleton from '../components/Skeleton'
import { PlayableCover, PlayableRow } from '../components/PlayableRow'
import { useCoverColor } from '../hooks/useCoverColor'
import type { ArtistDetail } from '../types'

const RANGES = [
    { key: 'short_term', label: '4 weeks' },
    { key: 'medium_term', label: '6 months' },
    { key: 'long_term', label: '1 year' },
] as const

// Line of the artist's 4-week rank on each saved day (higher on the chart = better rank)
const RankChart = ({ history }: { history: ArtistDetail['history'] }) => {
    const ranked = history.filter(point => point.rank !== null)
    if (history.length < 2 || ranked.length === 0) {
        return <p className="mt-3 text-sm text-[#D8BDD3]">This fills in as SongScape saves your rankings each day.</p>
    }

    const width = 600
    const height = 140
    const worst = Math.max(...ranked.map(point => point.rank!), 10)
    const x = (i: number) => (i / (history.length - 1)) * width
    const y = (rank: number) => ((rank - 1) / (worst - 1)) * (height - 20) + 10

    // Breaks the line on days they weren't in your top 50
    const segments: string[] = []
    let current = ''
    history.forEach((point, i) => {
        if (point.rank === null) {
            if (current) segments.push(current)
            current = ''
        } else {
            current += `${current ? ' L' : 'M'}${x(i).toFixed(1)},${y(point.rank).toFixed(1)}`
        }
    })
    if (current) segments.push(current)

    const format = (date: string) => new Date(`${date}T00:00`).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })

    return (
        <figure className="mt-3">
            <svg viewBox={`0 0 ${width} ${height}`} className="h-36 w-full overflow-visible" role="img" aria-label="Rank over time">
                <line x1="0" x2={width} y1={y(1)} y2={y(1)} stroke="#FFF2E3" strokeOpacity="0.1" />
                {segments.map((d, i) => (
                    <path key={i} d={d} fill="none" stroke="#E9A15B" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
                ))}
                {history.map((point, i) => point.rank !== null && (
                    <circle key={point.date} cx={x(i)} cy={y(point.rank)} r="4" fill="#E9A15B">
                        <title>{`${format(point.date)}: #${point.rank}`}</title>
                    </circle>
                ))}
            </svg>
            <figcaption className="mt-1 flex justify-between text-xs text-[#D8BDD3]/70">
                <span>{format(history[0].date)}</span>
                <span>Top of the chart is #1</span>
                <span>{format(history[history.length - 1].date)}</span>
            </figcaption>
        </figure>
    )
}

// Everything SongScape knows about one artist in your listening
export default function Artist() {
    const { id = '' } = useParams()
    const navigate = useNavigate()
    // Results are kept with the artist ID they're for, so going to another artist shows loading again
    const [result, setResult] = useState<{ id: string; detail?: ArtistDetail; error?: string } | null>(null)
    const detail = result?.id === id ? result.detail ?? null : null
    const error = result?.id === id ? result.error ?? '' : ''
    const color = useCoverColor(detail?.artist.image ?? undefined) ?? '#5C2750'

    useEffect(() => {
        fetch(`/api/stats/artists/${encodeURIComponent(id)}`).then(async response => {
            if (response.status === 401) {
                navigate('/', { replace: true })
                return
            }
            const data = await response.json().catch(() => ({}))
            if (!response.ok) throw new Error(data.message ?? 'Could not load this artist.')
            setResult({ id, detail: data })
        }).catch((caught: Error) => setResult({ id, error: caught.message }))
    }, [id, navigate])

    return (
        <PageShell>
            <Link to="/dashboard" className="text-sm text-[#D8BDD3] hover:text-[#FFF2E3]">← Back to your dashboard</Link>

            {error && <p role="alert" className="mt-8 text-[#D8BDD3]">{error}</p>}

            {!detail && !error && (
                <div className="mt-8 space-y-4">
                    <Skeleton className="h-48" />
                    <Skeleton className="h-64" />
                </div>
            )}

            {detail && (
                <>
                    <div
                        className="mt-8 flex flex-col gap-6 rounded-2xl p-6 sm:flex-row sm:items-center"
                        style={{ backgroundImage: `linear-gradient(to right, #43203E, color-mix(in srgb, ${color} 70%, #43203E))` }}
                    >
                        {detail.artist.image && (
                            <img src={detail.artist.image} alt="" className="size-36 shrink-0 rounded-full object-cover sm:size-44" />
                        )}
                        <div>
                            <p className="text-sm text-[#D8BDD3]">Artist</p>
                            <h1 className="mt-1 font-[Playfair] text-4xl font-bold sm:text-5xl">{detail.artist.name}</h1>
                            {detail.playsLast30Days !== null && (
                                <p className="mt-2 text-[#FFF2E3]/80">
                                    {detail.playsLast30Days} {detail.playsLast30Days === 1 ? 'play' : 'plays'} in the last 30 days
                                </p>
                            )}
                        </div>
                    </div>

                    {/* Rank in each time range */}
                    <div className="mt-6 grid grid-cols-3 gap-3">
                        {RANGES.map(range => (
                            <div key={range.key} className="rounded-2xl border border-[#FFF2E3]/10 bg-white/5 p-4">
                                <p className="font-[Playfair] text-3xl font-bold">
                                    {detail.ranks[range.key] ? `#${detail.ranks[range.key]}` : '–'}
                                </p>
                                <p className="mt-1 text-sm text-[#D8BDD3]">Last {range.label}</p>
                            </div>
                        ))}
                    </div>

                    <div className="mt-8 grid grid-cols-1 gap-8 md:grid-cols-2">
                        <section>
                            <h2 className="font-[Playfair] text-2xl font-semibold">Your songs by {detail.artist.name}</h2>
                            {detail.tracks.length === 0 ? (
                                <p className="mt-3 text-sm text-[#D8BDD3]">None of their songs are in your top 50 right now.</p>
                            ) : (
                                <ol className="mt-3 space-y-1">
                                    {detail.tracks.map(({ track, ranks }) => (
                                        <li key={track.id}>
                                            <PlayableRow track={track} className="gap-3 py-1.5">
                                                <PlayableCover src={track.cover} className="size-10" />
                                                <div className="min-w-0">
                                                    <p className="truncate text-sm font-semibold" title={track.title}>{track.title}</p>
                                                    <p className="truncate text-xs text-[#D8BDD3]">
                                                        {RANGES.filter(range => ranks[range.key]).map(range => `${range.label} #${ranks[range.key]}`).join(' · ')}
                                                    </p>
                                                </div>
                                            </PlayableRow>
                                        </li>
                                    ))}
                                </ol>
                            )}
                        </section>

                        <section>
                            <h2 className="font-[Playfair] text-2xl font-semibold">Rank over time</h2>
                            <p className="mt-1 text-sm text-[#D8BDD3]">Their rank in your last 4 weeks, on each day SongScape saved it.</p>
                            <RankChart history={detail.history} />
                        </section>
                    </div>
                </>
            )}
        </PageShell>
    )
}
