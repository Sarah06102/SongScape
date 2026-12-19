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
