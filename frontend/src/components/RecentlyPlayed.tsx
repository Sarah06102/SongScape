import type { RecentPlay } from '../types'
import { clockTime, timeAgo } from '../lib/formatTime'
import { PlayableCover, PlayableRow } from './PlayableRow'
import Skeleton from './Skeleton'

type RecentlyPlayedProps = {
    plays: RecentPlay[] | null
    error: string
}

// Timeline of your latest plays, from the plays SongScape saves
export default function RecentlyPlayed({ plays, error }: RecentlyPlayedProps) {
    return (
        <section>
            <h2 className="font-[Playfair] text-2xl font-semibold">Recently played</h2>
            {error && <p role="alert" className="mt-3">{error}</p>}

            {plays === null && !error && (
                <div className="mt-3 space-y-3">
                    {Array.from({ length: 5 }, (_, i) => <Skeleton key={i} className="h-10" />)}
                </div>
            )}

            {plays?.length === 0 && (
                <p className="mt-3 text-sm text-[#D8BDD3]">Nothing saved yet. Play something on Spotify and check back.</p>
            )}

            {plays && plays.length > 0 && (
                // Scrolls inside the card so a long history doesn't stretch the page
                <ol className="-mx-2 mt-3 max-h-[26rem] space-y-1 overflow-y-auto px-2">
                    {plays.map(play => (
                        <li key={play.playedAt}>
                            <PlayableRow track={play} className="gap-3 py-1.5">
                                <PlayableCover src={play.cover} className="size-10" />
                                <div className="min-w-0">
                                    <p className="truncate text-sm font-semibold" title={play.title}>{play.title}</p>
                                    <p className="truncate text-sm text-[#D8BDD3]">{play.artist}</p>
                                </div>
                                <time
                                    dateTime={play.playedAt}
                                    title={new Date(play.playedAt).toLocaleString()}
                                    className="ml-auto shrink-0 text-right text-xs text-[#D8BDD3]/80"
                                >
                                    {clockTime(play.playedAt)}
                                    <span className="block text-[#D8BDD3]/60">{timeAgo(play.playedAt)}</span>
                                </time>
                            </PlayableRow>
                        </li>
                    ))}
                </ol>
            )}
        </section>
    )
}
