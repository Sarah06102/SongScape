// Maps each button label to its Spotify time range
export const timeRanges = [
    { label: '4 weeks', value: 'short_term' },
    { label: '6 months', value: 'medium_term' },
    { label: '1 year', value: 'long_term' },
] as const

export type TimeRange = (typeof timeRanges)[number]['value']
