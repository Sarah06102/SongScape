import type { RotationShifts as Shifts, Track } from '../types'
import { PlayableCover, PlayableRow } from './PlayableRow'
import SavePlaylistButton from './SavePlaylistButton'

type RotationShiftsProps = {
    shifts: Shifts | null
    error: string
}

type GroupProps = {
    title: string
    description: string
    accent: string
    tracks: Track[]
    emptyMessage: string
    source: 'newObsessions' | 'staples' | 'fellOff' | 'forgotten'
}

// One column: a heading, a short explanation, and up to five tracks
const Group = ({ title, description, accent, tracks, emptyMessage, source }: GroupProps) => (
    <div className="flex flex-col rounded-2xl border border-[#FFF2E3]/10 bg-white/5 p-5">
        <h3 className="flex items-center gap-2 font-semibold">
            <span aria-hidden="true" className="size-2 rounded-full" style={{ backgroundColor: accent }} />
            {title}
        </h3>
        <p className="mt-1 text-sm text-[#D8BDD3]/80">{description}</p>

        {tracks.length > 0 ? (
            <ol className="mt-4 space-y-1">
                {tracks.map(track => (
                    <li key={track.id}>
                        <PlayableRow track={track} className="gap-3 py-1">
                            <PlayableCover src={track.cover} className="size-10" />
                            <div className="min-w-0">
                                <p className="truncate text-sm font-semibold" title={track.title}>{track.title}</p>
                                <p className="truncate text-sm text-[#D8BDD3]">{track.artist}</p>
                            </div>
                        </PlayableRow>
                    </li>
                ))}
            </ol>
        ) : (
            <p className="mt-4 text-sm text-[#D8BDD3]/70">{emptyMessage}</p>
        )}

        {/* Saves the whole list (up to 50 songs), not just the five shown */}
        {tracks.length > 0 && (
            <div className="mt-auto pt-4">
                <SavePlaylistButton source={source} size="small" />
            </div>
        )}
    </div>
)

// Compares 4 weeks, 6 months, and 1 year to show how your taste is changing
export default function RotationShifts({ shifts, error }: RotationShiftsProps) {
    return (
        <section className="mt-10 border-t border-white/20 pt-6">
            <h2 className="font-[Playfair] text-2xl font-semibold">How your rotation is shifting</h2>
            <p className="mt-1 text-sm text-[#D8BDD3]">Comparing your last 4 weeks, 6 months, and year.</p>
            {error && <p role="alert" className="mt-3">{error}</p>}

            {shifts && (
                <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                    <Group
                        title="New obsessions"
                        description="On repeat lately, but not in your top for the year."
                        accent="#E9A15B"
                        tracks={shifts.newObsessions}
                        source="newObsessions"
                        emptyMessage="Nothing new lately. You know what you like."
                    />
                    <Group
                        title="All-time staples"
                        description="In your top for 4 weeks, 6 months, and the year."
                        accent="#C98BBE"
                        tracks={shifts.staples}
                        source="staples"
                        emptyMessage="No song has stayed in all three yet."
                    />
                    <Group
                        title="Fell off"
                        description="Big this year and the last 6 months, but not your last 4 weeks."
                        accent="#8A7F9E"
                        tracks={shifts.fellOff}
                        source="fellOff"
                        emptyMessage="Nothing has dropped off. Loyal."
                    />
                    <Group
                        title="Forgotten favorites"
                        description="In your top for the year, but gone for the last 6 months."
                        accent="#6FA8A0"
                        tracks={shifts.forgotten}
                        source="forgotten"
                        emptyMessage="You haven't forgotten anyone."
                    />
                </div>
            )}
        </section>
    )
}
