import type { Track } from '../types'
import MovementBadge from './MovementBadge'
import { PlayableCover, PlayableRow } from './PlayableRow'
import Skeleton from './Skeleton'

type TopTracksProps = {
    tracks: Track[]
    // Rank number of the first track in the list
    startRank?: number
    error: string
    loading?: boolean
}

// Ranked list of top tracks
export default function TopTracks({ tracks, startRank = 1, error, loading = false }: TopTracksProps) {
    return (
        <section>
            <h2 className="font-[Playfair] text-2xl font-semibold">Top tracks</h2>
            {error && <p role="alert">{error}</p>}

            {tracks.length === 0 && loading && (
                <div className="mt-3 space-y-3">
                    {Array.from({ length: 4 }, (_, i) => <Skeleton key={i} className="h-14" />)}
                </div>
            )}

            <ol className={`mt-3 divide-y divide-white/15 transition-opacity ${loading ? 'opacity-50' : ''}`}>
                {tracks.map((track, index) => (
                    <li key={track.id}>
                        <PlayableRow track={track} className="gap-4 py-3">
                            <span className="w-5 shrink-0 text-sm text-[#D8BDD3]">{index + startRank}</span>
                            <PlayableCover src={track.cover} className="size-12" />
                            {/* min-w-0 lets long titles truncate instead of squeezing the cover */}
                            <div className="min-w-0">
                                <p className="truncate font-semibold" title={track.title}>{track.title}</p>
                                <p className="truncate text-sm text-[#D8BDD3]">{track.artist}</p>
                            </div>
                            <MovementBadge movement={track.movement} className="ml-auto shrink-0" />
                        </PlayableRow>
                    </li>
                ))}
            </ol>
        </section>
    )
}
