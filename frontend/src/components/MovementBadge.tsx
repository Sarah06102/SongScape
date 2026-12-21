import type { Movement } from '../types'

type MovementBadgeProps = {
    movement: Movement | undefined
    className?: string
}

// Small ▲3 / ▼2 / NEW / – label showing how a rank changed since the last snapshot
export default function MovementBadge({ movement, className = '' }: MovementBadgeProps) {
    if (movement === null || movement === undefined) return null

    if (movement === 'new') {
        return (
            <span className={`rounded-full bg-[#E9A15B]/20 px-2 py-0.5 text-xs font-semibold tracking-wide text-[#F2BE86] ${className}`}>
                NEW
            </span>
        )
    }

    if (movement === 0) {
        return (
            <span className={`text-xs text-[#D8BDD3]/60 ${className}`} title="Same rank as before">
                –
            </span>
        )
    }

    const up = movement > 0
    return (
        <span
            className={`text-xs font-semibold tabular-nums ${up ? 'text-[#9FD8B4]' : 'text-[#E39AA8]'} ${className}`}
            title={`${up ? 'Up' : 'Down'} ${Math.abs(movement)} since last time`}
        >
            {up ? '▲' : '▼'}
            {Math.abs(movement)}
        </span>
    )
}
