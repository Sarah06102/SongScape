import type { MonthlyNumberOne } from '../types'
import { PlayableCover, PlayableRow } from './PlayableRow'

type MonthlyNumberOnesProps = {
    months: MonthlyNumberOne[]
}

// Turns "2026-12" into "December 2026"
const formatMonth = (month: string) => {
    const [year, monthNumber] = month.split('-').map(Number)
    return new Date(year, monthNumber - 1, 1).toLocaleDateString(undefined, { month: 'long', year: 'numeric' })
}

// Your #1 track each month, built from the snapshots SongScape saves on each visit
export default function MonthlyNumberOnes({ months }: MonthlyNumberOnesProps) {
    if (months.length === 0) return null

    return (
        <section className="mt-10 border-t border-white/20 pt-6">
            <h2 className="font-[Playfair] text-2xl font-semibold">Your #1 each month</h2>
            <p className="mt-1 text-sm text-[#D8BDD3]">
                Your top track of the last 4 weeks, saved each month you visit. This fills in over time.
            </p>

            <ol className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {months.map(({ month, track }) => (
                    <li key={month} className="rounded-2xl border border-[#FFF2E3]/10 bg-white/5 p-3">
                        <p className="px-1 text-xs uppercase tracking-wider text-[#D8BDD3]/80">{formatMonth(month)}</p>
                        <PlayableRow track={track} className="mt-2 gap-3 py-1">
                            <PlayableCover src={track.cover} className="size-12" />
                            <div className="min-w-0">
                                <p className="truncate font-semibold" title={track.title}>{track.title}</p>
                                <p className="truncate text-sm text-[#D8BDD3]">{track.artist}</p>
                            </div>
                        </PlayableRow>
                    </li>
                ))}
            </ol>
        </section>
    )
}
