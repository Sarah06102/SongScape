import { useState } from 'react'

// Dashboard card: get a private link that lets a friend compare their taste with yours
export default function TasteMatchInvite() {
    const [link, setLink] = useState('')
    const [status, setStatus] = useState<'idle' | 'loading' | 'copied' | 'error'>('idle')

    const getLink = async () => {
        setStatus('loading')
        try {
            const response = await fetch('/api/match/code')
            if (!response.ok) throw new Error()
            const { code } = await response.json()
            setLink(`${window.location.origin}/match/${code}`)
            setStatus('idle')
        } catch {
            setStatus('error')
        }
    }

    const share = async () => {
        // Phones get the share sheet; everywhere else copies the link
        if (navigator.share) {
            try {
                await navigator.share({ title: 'SongScape taste match', text: 'Compare your music taste with mine', url: link })
                return
            } catch {
                // Share sheet closed: fall back to copying
            }
        }
        await navigator.clipboard.writeText(link)
        setStatus('copied')
        window.setTimeout(() => setStatus('idle'), 2000)
    }

    const button = 'cursor-pointer rounded-xl border border-[#FFF2E3]/25 px-4 py-2 text-sm transition-colors duration-200 hover:bg-white/10 disabled:cursor-default disabled:opacity-50'

    return (
        <section className="mt-10 border-t border-white/20 pt-6">
            <h2 className="font-[Playfair] text-2xl font-semibold">Taste match</h2>
            <p className="mt-1 text-sm text-[#D8BDD3]">
                Send a friend your link. When they open it, they'll see how much your music overlaps, the artists you share, and songs you'd like from each other.
            </p>

            <div className="mt-4 flex flex-wrap items-center gap-3">
                {link ? (
                    <>
                        <code className="max-w-full truncate rounded-lg bg-white/5 px-3 py-2 text-sm text-[#D8BDD3]">{link}</code>
                        <button type="button" onClick={share} className={button}>
                            {status === 'copied' ? 'Copied!' : 'Share link'}
                        </button>
                    </>
                ) : (
                    <button type="button" onClick={getLink} disabled={status === 'loading'} className={button}>
                        {status === 'loading' ? 'Making link…' : 'Get my match link'}
                    </button>
                )}
                {status === 'error' && <span role="alert" className="text-sm text-[#D8BDD3]">Could not make your link. Try again.</span>}
            </div>
            <p className="mt-2 text-xs text-[#D8BDD3]/70">Your friend needs to be on SongScape's access list to log in.</p>
        </section>
    )
}
