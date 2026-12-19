import { createContext, useContext } from 'react'
import type { Track } from '../types'

type PlayerContextValue = {
    // The track open in the mini player, or null when it's closed
    current: Track | null
    play: (track: Track) => void
}

// Lets any track on the dashboard open the mini player without passing props through every component
export const PlayerContext = createContext<PlayerContextValue>({ current: null, play: () => {} })

export const usePlayer = () => useContext(PlayerContext)
