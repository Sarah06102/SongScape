import { useEffect, useState, type CSSProperties } from 'react'
import { FaArrowRightLong } from "react-icons/fa6";

const covers = [
    '/covers/pnd.jpeg',
    '/covers/steve.jpeg',
    '/covers/olivia.jpeg',
    '/covers/mac.jpeg',
    '/covers/drake.jpeg',
    '/covers/sza.jpeg',
]

// Where a cover sits depending on its offset from the active one
const slotStyles: Record<'left' | 'center' | 'right' | 'hidden', CSSProperties> = {
    left: { left: '6%', top: '22%', width: '46%', rotate: '-12deg', zIndex: 0, opacity: 1 },
    center: { left: '23%', top: '12%', width: '54%', rotate: '0deg', zIndex: 10, opacity: 1 },
    right: { left: '48%', top: '22%', width: '46%', rotate: '12deg', zIndex: 0, opacity: 1 },
    hidden: { left: '27%', top: '22%', width: '46%', rotate: '0deg', zIndex: 0, opacity: 0 },
}

const glowColors = ['#5255A6', '#A970CC', '#D9A441', '#A14D58', '#497DA8', '#C16C92']

const getSlot = (index: number, active: number) => {
    const offset = (index - active + covers.length) % covers.length
    if (offset === 0) return 'center'
    if (offset === 1) return 'right'
    if (offset === covers.length - 1) return 'left'
    return 'hidden'
}

const Home = () => {
    const [activeCover, setActiveCover] = useState(1);
    const [isHovering, setIsHovering] = useState(false);

    useEffect(() => {
        // Keeps the covers still if the user prefers reduced motion or is hovering the record
        if (isHovering || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

        // Moves the next cover to the center after four seconds
        const timer = window.setTimeout(() => {
            setActiveCover(i => (i + 1) % covers.length)
        }, 4000)

        return () => window.clearTimeout(timer)
    }, [activeCover, isHovering])

    return (
        <div className="bg-[#32152F] min-h-screen overflow-x-hidden">
            <main className="min-h-dvh bg-[radial-gradient(ellipse_at_75%_45%,#5C2750_0%,#32152F_70%)]">
                <header className="text-left px-6 py-6 sm:px-12"><h1 className="text-[#FFF2E3] font-[InstrumentSerif-Regular] font-bold text-4xl">SongScape</h1></header>
                <section className="grid items-center gap-10 px-6 py-16 sm:px-12 md:grid-cols-2">
                    {/* Left side - Text + Button for Spotify Login */}
                    <div>
                        <h1 className="text-[#FFF2E3] text-5xl font-[Playfair]">See what you've been listening to.</h1>
                        <p className="text-[#D8BDD3] mt-4">Explore your top tracks and artists from Spotify.</p>
                        <button type="button" onClick={() => window.location.assign('http://127.0.0.1:3001/api/auth/login')} className="bg-[#FFF0D8] mt-6 text-[#32152F] rounded-full px-6 py-3 flex flex-row gap-3 items-center cursor-pointer hover:bg-amber-50 transition-all ease-in-out duration-200">
                            <img src="/spotify-icon.webp" className="size-6 shrink-0 object-contain brightness-0" />
                            <span>Connect Spotify</span>
                            <FaArrowRightLong />
                        </button>
                    </div>

                    {/* Right side - Turntable + Album Covers */}
                    <div className="group relative mx-auto aspect-[4/3] w-full max-w-lg" onMouseEnter={() => setIsHovering(true)}onMouseLeave={() => setIsHovering(false)}>
                        {/* Changes the glow with the active cover */}
                        <span aria-hidden="true" className="glow-breathe pointer-events-none absolute inset-[12%] rounded-full opacity-40 blur-3xl motion-safe:transition-colors motion-safe:duration-700" style={{ backgroundColor: glowColors[activeCover] ?? '#5C2750' }} />

                        {/* Slides a spinning vinyl out from behind the center cover */}
                        <div key={`vinyl-${activeCover}`} aria-hidden="true" className="vinyl-peek pointer-events-none absolute left-[39%] top-[15%] z-[1] aspect-square w-[49%]">
                            {/* Pulls the record further out on hover to show the label */}
                            <div className="relative size-full motion-safe:transition-transform motion-safe:duration-700 motion-safe:ease-out group-hover:translate-x-[35%]">
                                <div className="vinyl-disc relative size-full rounded-full shadow-[0_10px_30px_rgba(0,0,0,0.5)]">
                                    <img src={covers[activeCover]} alt="" className="absolute inset-[33%] size-[34%] rounded-full object-cover" />
                                    <span className="absolute inset-[48.5%] rounded-full bg-[#1a0d18]" />
                                </div>
                                {/* Light reflection that stays still while the grooves spin */}
                                <span className="vinyl-sheen absolute inset-0 rounded-full" />
                            </div>
                        </div>

                        {/* Tonearm drops onto the record, lifts when you pull the record out */}
                        <svg key={`arm-${activeCover}`} aria-hidden="true" viewBox="0 0 100 100" className="pointer-events-none absolute left-[39%] top-[15%] z-20 aspect-square w-[49%] overflow-visible">
                            <g className="tonearm-hover">
                                <g className="tonearm-drop">
                                    <rect x="100" y="-9" width="6" height="8" rx="1.5" fill="#B9A9B6" transform="rotate(20 103 -5)" />
                                    <path d="M98 4 L90 36 L85 50" fill="none" stroke="#E9DCE6" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                                    <rect x="82.5" y="48" width="5" height="8" rx="1" fill="#E9DCE6" transform="rotate(18 85 52)" />
                                </g>
                            </g>
                            <circle cx="98" cy="4" r="5.5" fill="#2A1427" stroke="#E9DCE6" strokeWidth="1" />
                            <circle cx="98" cy="4" r="2" fill="#E9DCE6" />
                        </svg>

                        {/* Every cover slides between left, center, right, and hidden */}
                        {covers.map((cover, index) => {
                            const slot = getSlot(index, activeCover)
                            const isHidden = slot === 'hidden'

                            return (
                                <button
                                    key={cover}
                                    type="button"
                                    aria-label={`Show cover ${index + 1}`}
                                    aria-pressed={slot === 'center'}
                                    aria-hidden={isHidden}
                                    tabIndex={isHidden ? -1 : 0}
                                    onClick={() => setActiveCover(index)}
                                    style={slotStyles[slot]}
                                    className={`absolute aspect-square cursor-pointer overflow-hidden rounded-lg shadow-xl motion-safe:transition-all motion-safe:duration-700 motion-safe:ease-[cubic-bezier(0.22,1,0.36,1)] ${isHidden ? 'pointer-events-none' : ''}`}
                                >
                                    <img src={cover} alt="" className="size-full object-cover" />
                                </button>
                            )
                        })}
                    </div>
                </section>
            </main>
        </div>
    )
}

export default Home
