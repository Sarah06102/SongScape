// Shared shapes for data returned by the stats API

// Rank change since the last snapshot: up (positive), down (negative), 'new', or null when there's nothing to compare yet
export type Movement = number | 'new' | null

export type Track = {
    id: string
    title: string
    artist: string
    cover: string
    movement?: Movement
}

export type Artist = {
    id: string
    name: string
    image: string | null
    movement?: Movement
}

// How the user's listening has changed between time ranges
export type RotationShifts = {
    newObsessions: Track[]
    staples: Track[]
    fellOff: Track[]
    forgotten: Track[]
}

// How old the music in the user's top 50 is
export type Eras = {
    trackCount: number
    averageYear: number | null
    oldest: (Track & { year: number }) | null
    newest: (Track & { year: number }) | null
    decades: { decade: number; count: number }[]
}

// Your #1 track (4-week range) for one month
export type MonthlyNumberOne = {
    month: string
    track: Track
}

// When the user listens, built from plays SongScape has saved
export type ListeningClock = {
    heatmap: { weekday: number; hour: number; plays: number }[]
    minutesThisWeek: number
    minutesLastWeek: number
    streakDays: number
    totalPlays: number
    trackingSince: string | null
}

// A saved play, newest first
export type RecentPlay = Track & { playedAt: string }

// Most-played songs over a period, counted from saved plays
export type PlayCounts = {
    days: number
    totalPlays: number
    uniqueTracks: number
    tracks: { track: Track; plays: number }[]
}

// One artist's page: ranks per range, your songs by them, plays, and rank history
export type ArtistDetail = {
    artist: Artist
    ranks: Record<'short_term' | 'medium_term' | 'long_term', number | null>
    tracks: { track: Track; ranks: Record<'short_term' | 'medium_term' | 'long_term', number | null> }[]
    playsLast30Days: number | null
    history: { date: string; rank: number | null }[]
}

// How your taste compares with a friend's
export type TasteMatch = {
    friendName: string
    yourName: string | null
    rangeLabel: string
    friendUpdatedOn: string
    score: number
    sharedArtistCount: number
    sharedArtists: Artist[]
    sharedTracks: Track[]
    theirPicks: Track[]
}
