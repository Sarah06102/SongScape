// Shared shapes for data returned by the stats API
export type Track = {
    id: string
    title: string
    artist: string
    cover: string
}

export type Artist = {
    id: string
    name: string
    image: string | null
}

// How the user's listening has changed between time ranges
export type RotationShifts = {
    newObsessions: Track[]
    staples: Track[]
    fellOff: Track[]
}

// How old the music in the user's top 50 is
export type Eras = {
    trackCount: number
    averageYear: number | null
    oldest: (Track & { year: number }) | null
    newest: (Track & { year: number }) | null
    decades: { decade: number; count: number }[]
}
