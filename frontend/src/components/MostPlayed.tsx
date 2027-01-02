import type { PlayCounts } from '../types'
import { PlayableCover, PlayableRow } from './PlayableRow'
import Skeleton from './Skeleton'

type MostPlayedProps = {
    counts: PlayCounts | null
    error: string
}

// Your most-played songs, counted from plays SongScape has saved
export default function MostPlayed({ counts, error }: MostPlayedProps) {
    const top = counts?.tracks[0]?.plays ?? 1

    return (
        <section>
            <h2 className="font-[Playfair] text-2xl font-semibold">Most played</h2>
            <p className="mt-1 text-sm text-[#D8BDD3]">
                {counts && counts.totalPlays > 0
                    ? `${counts.totalPlays.toLocaleString()} plays of ${counts.uniqueTracks.toLocaleString()} songs in the last ${counts.days} days.`
                    : `Play counts from the last 30 days.`}
            </p>
            {error && <p role="alert" className="mt-3">{error}</p>}

            {counts === null && !error && (
                <div className="mt-3 space-y-3">
                    {Array.from({ length: 5 }, (_, i) => <Skeleton key={i} className="h-10" />)}
                </div>
            )}

            {counts?.tracks.length === 0 && (
                <p className="mt-3 text-sm text-[#D8BDD3]">No plays counted yet. This fills in as SongScape saves your listening.</p>
            )}

            {counts && counts.tracks.length > 0 && (
                <ol className="mt-3 space-y-1">
                    {counts.tracks.map(({ track, plays }, index) => (
                        <li key={track.id}>
                            <PlayableRow track={track} className="gap-3 py-1.5">
                                <span className="w-5 shrink-0 text-sm text-[#D8BDD3]">{index + 1}</span>
                                <PlayableCover src={track.cover} className="size-10" />
                                <div className="min-w-0 flex-1">
                                    <p className="truncate text-sm font-semibold" title={track.title}>{track.title}</p>
                                    <p className="truncate text-xs text-[#D8BDD3]">{track.artist}</p>
                                    {/* Bar shows plays compared with your most-played song */}
                                    <span className="mt-1 block h-1 rounded-full bg-white/10">
                                        <span className="block h-full rounded-full bg-[#E9A15B]" style={{ width: `${(plays / top) * 100}%` }} />
                                    </span>
                                </div>
                                <span className="ml-2 shrink-0 text-sm font-semibold">
                                    {plays}
                                    <span className="font-normal text-[#D8BDD3]"> {plays === 1 ? 'play' : 'plays'}</span>
                                </span>
                            </PlayableRow>
                        </li>
                    ))}
                </ol>
            )}
        </section>
    )
}
