import type { Eras, Track } from '../types'
import { PlayableCover, PlayableRow } from './PlayableRow'

type EraStatsProps = {
    eras: Eras | null
    rangeLabel: string
    error: string
}

// One row for the oldest or newest track
const EraTrack = ({ label, track }: { label: string; track: Track & { year: number } }) => (
    <PlayableRow track={track} className="gap-3 py-1">
        <PlayableCover src={track.cover} className="size-12" />
        <div className="min-w-0">
            <p className="text-xs uppercase tracking-wider text-[#D8BDD3]/80">
                {label} · {track.year}
            </p>
            <p className="truncate font-semibold" title={track.title}>{track.title}</p>
            <p className="truncate text-sm text-[#D8BDD3]">{track.artist}</p>
        </div>
    </PlayableRow>
)

// Shows how old the music in your rotation is
export default function EraStats({ eras, rangeLabel, error }: EraStatsProps) {
    const maxCount = Math.max(1, ...(eras?.decades.map(d => d.count) ?? []))

    return (
        <section className="mt-10 border-t border-white/20 pt-6">
            <h2 className="font-[Playfair] text-2xl font-semibold">Your rotation by era</h2>
            <p className="mt-1 text-sm text-[#D8BDD3]">Based on your top 50 for the last {rangeLabel}.</p>
            {error && <p role="alert" className="mt-3">{error}</p>}

            {eras && eras.averageYear === null && (
                <p className="mt-4 text-[#D8BDD3]">Not enough listening yet to work out your eras.</p>
            )}

            {eras && eras.averageYear !== null && (
                <div className="mt-5 grid grid-cols-1 gap-8 md:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)]">
                    {/* Average year and the two extremes */}
                    <div className="rounded-2xl border border-[#FFF2E3]/10 bg-white/5 p-6">
                        <p className="text-sm text-[#D8BDD3]">Your rotation averages</p>
                        <p className="font-[Playfair] text-7xl font-bold">{eras.averageYear}</p>

                        <div className="mt-6 space-y-2">
                            {eras.oldest && <EraTrack label="Oldest" track={eras.oldest} />}
                            {eras.newest && <EraTrack label="Newest" track={eras.newest} />}
                        </div>
                    </div>

                    {/* Songs per decade as bars */}
                    <div>
                        <p className="text-sm text-[#D8BDD3]">Songs per decade</p>
                        <ul className="mt-3 space-y-3">
                            {eras.decades.map(({ decade, count }) => (
                                <li key={decade} className="flex items-center gap-3">
                                    <span className="w-14 shrink-0 text-sm text-[#D8BDD3]">{decade}s</span>
                                    <div className="h-3 flex-1 overflow-hidden rounded-full bg-white/10">
                                        <div
                                            className="h-full rounded-full bg-[#E9A15B] motion-safe:transition-[width] motion-safe:duration-700"
                                            style={{ width: `${(count / maxCount) * 100}%` }}
                                        />
                                    </div>
                                    <span className="w-8 shrink-0 text-right text-sm tabular-nums">{count}</span>
                                </li>
                            ))}
                        </ul>
                    </div>
                </div>
            )}
        </section>
    )
}
