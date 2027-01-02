import { useMemo, useState, type ReactNode } from 'react'
import Navbar from './Navbar'
import MiniPlayer from './MiniPlayer'
import { PlayerContext } from '../context/player'
import type { Track } from '../types'

// Page frame for the artist and match pages: background, navbar, and the mini player
export default function PageShell({ children }: { children: ReactNode }) {
    const [playing, setPlaying] = useState<Track | null>(null)
    const player = useMemo(() => ({ current: playing, play: setPlaying }), [playing])

    return (
        <PlayerContext.Provider value={player}>
            <main className={`relative isolate min-h-dvh overflow-hidden bg-[#32152F] text-[#FFF2E3] ${playing ? 'pb-52' : 'pb-12'}`}>
                <Navbar variant="dashboard" />
                <section className="mx-auto max-w-6xl px-6 pt-8 sm:px-12">{children}</section>
            </main>
            {playing && <MiniPlayer track={playing} onClose={() => setPlaying(null)} />}
        </PlayerContext.Provider>
    )
}
