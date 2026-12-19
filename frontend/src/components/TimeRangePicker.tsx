import { timeRanges, type TimeRange } from '../timeRanges'

type TimeRangePickerProps = {
    value: TimeRange
    onChange: (range: TimeRange) => void
}

// Tabs for switching between 4 weeks, 6 months, and 1 year
export default function TimeRangePicker({ value, onChange }: TimeRangePickerProps) {
    return (
        <div className="inline-flex divide-x divide-[#FFF2E3]/25 overflow-hidden rounded-xl border border-[#FFF2E3]/25">
            {timeRanges.map(range => (
                <button
                    key={range.value}
                    type="button"
                    onClick={() => onChange(range.value)}
                    aria-pressed={value === range.value}
                    className={`cursor-pointer px-4 py-2 text-sm transition-colors duration-200 ${
                        value === range.value ? 'bg-[#FFF2E3] text-[#32152F]' : 'hover:bg-white/10'
                    }`}>
                    {range.label}
                </button>
            ))}
        </div>
    )
}
