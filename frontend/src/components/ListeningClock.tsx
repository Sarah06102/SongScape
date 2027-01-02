import { useEffect, useState } from 'react'
import type { ListeningClock as Clock } from '../types'

type ListeningClockProps = {
    clock: Clock | null
    error: string
}

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
const WEEKDAY_NAMES = ['Mondays', 'Tuesdays', 'Wednesdays', 'Thursdays', 'Fridays', 'Saturdays', 'Sundays']

// Below this, the heatmap is mostly empty, so we explain instead of showing it
const MIN_PLAYS = 20

// 0 -> "12am", 13 -> "1pm"
const formatHour = (hour: number) => `${hour % 12 === 0 ? 12 : hour % 12}${hour < 12 ? 'am' : 'pm'}`

// "2026-12-19" -> "Dec 19"
const formatDay = (day: string) =>
    new Date(`${day}T00:00`).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })

// Names the part of the day an hour falls in
const partOfDay = (hour: number) =>
    hour >= 5 && hour < 12 ? 'in the morning'
        : hour >= 12 && hour < 17 ? 'in the afternoon'
            : hour >= 17 && hour < 21 ? 'in the evening'
                : 'late at night'

// Plain-English summary of the heatmap, e.g. "Most of your listening happens late at night..."
const describeListening = (grid: number[][]) => {
    const total = grid.flat().reduce((sum, plays) => sum + plays, 0)
    if (total === 0) return ''

    // Plays per hour across all days, then the busiest 3-hour stretch (wrapping past midnight)
    const byHour = Array.from({ length: 24 }, (_, hour) => grid.reduce((sum, hours) => sum + hours[hour], 0))
    let start = 0
    let best = -1
    for (let hour = 0; hour < 24; hour++) {
        const plays = byHour[hour] + byHour[(hour + 1) % 24] + byHour[(hour + 2) % 24]
        if (plays > best) { best = plays; start = hour }
    }
    const share = Math.round((best / total) * 100)

    // Busiest day of the week
    const byDay = grid.map(hours => hours.reduce((sum, plays) => sum + plays, 0))
    const busiestDay = byDay.indexOf(Math.max(...byDay))

    return `Most of your listening happens ${partOfDay((start + 1) % 24)}, between ${formatHour(start)} and ${formatHour((start + 3) % 24)} (${share}% of your plays). ${WEEKDAY_NAMES[busiestDay]} are your biggest listening day.`
}

// One stat box: a big number and a label
const Stat = ({ value, label, detail }: { value: string; label: string; detail?: string }) => (
    <div className="rounded-2xl border border-[#FFF2E3]/10 bg-white/5 p-4">
        <p className="font-[Playfair] text-3xl font-bold">{value}</p>
        <p className="mt-1 text-sm text-[#D8BDD3]">{label}</p>
        {detail && <p className="mt-1 text-xs text-[#D8BDD3]/70">{detail}</p>}
    </div>
)

// Heatmap of when you listen (weekday x hour), plus weekly minutes, streak, and peak time
export default function ListeningClock({ clock, error }: ListeningClockProps) {
    // The square being hovered, with where to draw its label on screen
    const [tip, setTip] = useState<{ cell: string; text: string; x: number; y: number } | null>(null)

    // Hides the label when the page scrolls, since it would no longer sit on its square
    useEffect(() => {
        if (!tip) return
        const hide = () => setTip(null)
        // On phones, tapping anywhere outside the squares hides it too
        const hideOnOutsideTap = (event: PointerEvent) => {
            if (!(event.target as Element).closest('[data-clock-cell]')) setTip(null)
        }
        window.addEventListener('scroll', hide, { capture: true, passive: true })
        document.addEventListener('pointerdown', hideOnOutsideTap)
        return () => {
            window.removeEventListener('scroll', hide, { capture: true })
            document.removeEventListener('pointerdown', hideOnOutsideTap)
        }
    }, [tip])

    // Shows the label above a square
    const showTip = (element: Element, cell: string, text: string) => {
        const box = element.getBoundingClientRect()
        setTip({ cell, text, x: box.left + box.width / 2, y: box.top })
    }

    // Turns the list into a 7 x 24 grid (weekday 1 = Monday)
    const grid = Array.from({ length: 7 }, () => Array<number>(24).fill(0))
    for (const { weekday, hour, plays } of clock?.heatmap ?? []) grid[weekday - 1][hour] = plays

    const max = Math.max(1, ...grid.flat())

    // Finds the busiest hour and weekday
    let peak = { weekday: 0, hour: 0, plays: 0 }
    grid.forEach((hours, weekday) => hours.forEach((plays, hour) => {
        if (plays > peak.plays) peak = { weekday, hour, plays }
    }))

    const summary = describeListening(grid)

    const change = clock && clock.minutesLastWeek > 0
        ? Math.round(((clock.minutesThisWeek - clock.minutesLastWeek) / clock.minutesLastWeek) * 100)
        : null

    return (
        <section className="mt-10 border-t border-white/20 pt-6">
            <h2 className="font-[Playfair] text-2xl font-semibold">Your listening clock</h2>
            <p className="mt-1 text-sm text-[#D8BDD3]">
                When you listen over the last 4 weeks
                {clock?.trackingSince ? `, from plays saved since ${formatDay(clock.trackingSince)}.` : '.'}
            </p>
            {error && <p role="alert" className="mt-3">{error}</p>}

            {clock && clock.totalPlays < MIN_PLAYS && (
                <p className="mt-4 rounded-2xl border border-[#FFF2E3]/10 bg-white/5 p-4 text-sm text-[#D8BDD3]">
                    SongScape has saved {clock.totalPlays} {clock.totalPlays === 1 ? 'play' : 'plays'} so far. It saves your
                    plays every 30 minutes while the app is running, so your clock will fill in over the next few days.
                </p>
            )}

            {clock && clock.totalPlays >= MIN_PLAYS && (
                <>
                    <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
                        <Stat
                            value={`${clock.minutesThisWeek.toLocaleString()} min`}
                            label="Listened in the last 7 days"
                            detail={change === null ? undefined : `${change >= 0 ? '+' : ''}${change}% vs the week before`}
                        />
                        <Stat
                            value={`${clock.streakDays} ${clock.streakDays === 1 ? 'day' : 'days'}`}
                            label="Listening streak"
                        />
                        <Stat
                            value={formatHour(peak.hour)}
                            label="Your peak time"
                            detail={`Most often on ${WEEKDAY_NAMES[peak.weekday]}`}
                        />
                    </div>

                    {summary && <p className="mt-6 text-sm text-[#FFF2E3]">{summary}</p>}

                    <p className="mt-2 text-xs text-[#D8BDD3]/70 sm:hidden">Swipe the grid to see the whole day.</p>
                    {/* Scrolls sideways on small screens instead of squashing the cells */}
                    <div className="mt-3 overflow-x-auto">
                        <div className="min-w-[40rem]">
                            {/* Hour labels every 3 hours */}
                            <div className="ml-10 grid grid-cols-24 gap-1 text-[10px] text-[#D8BDD3]/70">
                                {Array.from({ length: 24 }, (_, hour) => (
                                    <span key={hour}>{hour % 3 === 0 ? formatHour(hour) : ''}</span>
                                ))}
                            </div>

                            <div className="mt-1 space-y-1">
                                {grid.map((hours, weekday) => (
                                    <div key={weekday} className="flex items-center gap-1">
                                        <span className="w-9 shrink-0 text-xs text-[#D8BDD3]">{WEEKDAYS[weekday]}</span>
                                        <div className="grid flex-1 grid-cols-24 gap-1">
                                            {hours.map((plays, hour) => {
                                                const cell = `${weekday}-${hour}`
                                                const text = `${WEEKDAYS[weekday]} ${formatHour(hour)} · ${plays} ${plays === 1 ? 'play' : 'plays'}`
                                                return (
                                                <span
                                                    key={hour}
                                                    data-clock-cell
                                                    aria-label={text}
                                                    // Mouse: show while hovering
                                                    onPointerEnter={event => {
                                                        if (event.pointerType === 'mouse') showTip(event.currentTarget, cell, text)
                                                    }}
                                                    onPointerLeave={event => {
                                                        if (event.pointerType === 'mouse') setTip(null)
                                                    }}
                                                    // Touch: tap to show, tap again to hide
                                                    onPointerUp={event => {
                                                        if (event.pointerType === 'mouse') return
                                                        if (tip?.cell === cell) setTip(null)
                                                        else showTip(event.currentTarget, cell, text)
                                                    }}
                                                    className={`aspect-square rounded-sm hover:ring-1 hover:ring-[#FFF2E3]/70 ${
                                                        tip?.cell === cell ? 'ring-1 ring-[#FFF2E3]/70' : ''
                                                    }`}
                                                    style={{
                                                        backgroundColor: plays === 0
                                                            ? 'rgba(255, 242, 227, 0.05)'
                                                            : `rgba(233, 161, 91, ${0.2 + 0.8 * (plays / max)})`,
                                                    }}
                                                />
                                                )
                                            })}
                                        </div>
                                    </div>
                                ))}
                            </div>

                            {/* Fixed position so the label isn't cut off by the scrolling grid */}
                            {tip && (
                                <span
                                    role="tooltip"
                                    className="pointer-events-none fixed z-50 -translate-x-1/2 -translate-y-full whitespace-nowrap rounded-lg border border-[#FFF2E3]/15 bg-[#32152F] px-2.5 py-1 text-xs font-medium text-[#FFF2E3] shadow-lg"
                                    style={{ left: tip.x, top: tip.y - 6 }}
                                >
                                    {tip.text}
                                </span>
                            )}

                            <div className="mt-3 flex items-center justify-end gap-2 text-xs text-[#D8BDD3]/70">
                                Less
                                {[0.2, 0.47, 0.73, 1].map(opacity => (
                                    <span key={opacity} className="size-3 rounded-sm" style={{ backgroundColor: `rgba(233, 161, 91, ${opacity})` }} />
                                ))}
                                More
                            </div>
                        </div>
                    </div>
                </>
            )}
        </section>
    )
}
