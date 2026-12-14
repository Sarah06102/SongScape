import React from 'react'
import { HiMiniSignal } from 'react-icons/hi2'
import Navbar from '../components/Navbar'

const tracks = [
    { title: 'Come and See Me', artist: 'PARTYNEXTDOOR', cover: '/covers/pnd.jpeg' },
    { title: 'vampire', artist: 'Olivia Rodrigo', cover: '/covers/olivia.jpeg' },
    { title: 'This Old Dog', artist: 'Mac DeMarco', cover: '/covers/mac.jpeg' },
    { title: 'Passionfruit', artist: 'Drake', cover: '/covers/drake.jpeg' },
    { title: 'Good Days', artist: 'SZA', cover: '/covers/sza.jpeg' },
]

const artists = ['PARTYNEXTDOOR', 'Olivia Rodrigo', 'Mac DeMarco', 'SZA']
const topTrack = tracks[0]

const Dashboard = () => {
    return (
        <main className="min-h-dvh bg-[#32152F] p-8 text-[#FFF2E3]">
            <Navbar variant="dashboard" />
            <section>
                {/* Header text + tabs */}
                <div className="flex flex-wrap items-center justify-between gap-4">
                    <h1 className="font-[Playfair] text-4xl font-bold">Your Rotation</h1>

                    <div className="inline-flex divide-x divide-[#FFF2E3]/25 overflow-hidden rounded-xl border border-[#FFF2E3]/25">
                        <button type="button" className="bg-[#FFF2E3] px-4 py-2 text-sm text-[#32152F] cursor-pointer transition-all ease-in-out duration-200">4 weeks</button>
                        <button type="button" className="px-4 py-2 text-sm hover:bg-white/10 cursor-pointer transition-all ease-in-out duration-200">6 months</button>
                        <button type="button" className="px-4 py-2 text-sm hover:bg-white/10 cursor-pointer transition-all ease-in-out duration-200">1 year</button>
                    </div>
                </div>

                {/* Currently playing */}
                <div className="mt-4 flex flex-wrap items-center gap-3 rounded-xl border border-[#FFF2E3]/20 bg-white/5 px-4 py-2">
                    <img src="/covers/pnd.jpeg" alt="" className="size-10 rounded-md object-cover" />
                    <HiMiniSignal aria-hidden="true" className="text-[#D8BDD3]" />
                    <span className="text-sm text-[#D8BDD3]">Now playing</span>
                    <span className="font-semibold">Come and See Me</span>
                    <span className="text-sm text-[#D8BDD3]">PARTYNEXTDOOR</span>
                </div>

                {/* Top track */}
                <div className="mt-4 flex flex-col gap-5 rounded-2xl bg-linear-to-r from-[#43203E] to-[#87522F] p-5 sm:flex-row sm:items-center">
                    <img src={topTrack.cover} alt="" className="size-28 rounded-xl object-cover sm:size-40" />

                    <div>
                        <p className="text-sm text-[#D8BDD3]">Top track</p>
                        <h2 className="mt-1 font-[Playfair] text-3xl font-bold sm:text-5xl">
                            {topTrack.title}
                        </h2>
                        <p className="mt-2 text-[#FFF2E3]/80">{topTrack.artist}</p>
                    </div>
                </div>

                <div className="mt-6 grid gap-8 border-t border-white/20 pt-5 md:grid-cols-2">
                    {/* Ranked tracks */}
                    <section>
                        <h2 className="font-[Playfair] text-3xl font-bold">Top tracks</h2>

                        <ol className="mt-3 divide-y divide-white/15">
                            {tracks.map((track, index) => (
                                <li key={track.title} className="flex items-center gap-4 py-3">
                                    <span className="w-5 text-sm text-[#D8BDD3]">{index + 1}</span>
                                    <img src={track.cover} alt="" className="size-12 rounded-md object-cover" />
                                    <div>
                                        <p className="font-semibold">{track.title}</p>
                                        <p className="text-sm text-[#D8BDD3]">{track.artist}</p>
                                    </div>
                                </li>
                            ))}
                        </ol>
                    </section>

                    {/* Top artist tiles */}
                    <section>
                        <h2 className="font-[Playfair] text-3xl font-bold">Top artists</h2>

                        <ul className="mt-3 grid grid-cols-2 gap-3">
                            {artists.map(artist => (
                                <li key={artist} className="flex aspect-[3/2] items-end rounded-xl bg-[#4B2446] p-4 font-semibold">
                                    {artist}
                                </li>
                            ))}
                        </ul>
                    </section>
                </div>
            </section>
        </main>
    ) 
}

export default Dashboard