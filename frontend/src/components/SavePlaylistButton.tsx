import { useState } from 'react'
import type { TimeRange } from '../timeRanges'

type Source = 'rotation' | 'newObsessions' | 'staples' | 'fellOff' | 'forgotten'

type SavePlaylistButtonProps = {
    source: Source
    timeRange?: TimeRange
    label?: string
    disabled?: boolean
    // "small" fits inside a card; the default matches the Share Stats button
    size?: 'default' | 'small'
}

type Status =
    | { kind: 'idle' }
    | { kind: 'saving' }
    | { kind: 'saved'; url: string; count: number }
    | { kind: 'needs-permission' }
    | { kind: 'error'; message: string }

// Saves a list of songs as a private Spotify playlist, then links to it
export default function SavePlaylistButton({
    source, timeRange = 'short_term', label = 'Save as playlist', disabled = false, size = 'default',
}: SavePlaylistButtonProps) {
    const [status, setStatus] = useState<Status>({ kind: 'idle' })

    // Starts over when the list changes (e.g. a different time range)
    const [lastKey, setLastKey] = useState(`${source}-${timeRange}`)
    if (lastKey !== `${source}-${timeRange}`) {
        setLastKey(`${source}-${timeRange}`)
        setStatus({ kind: 'idle' })
    }

    const save = async () => {
        setStatus({ kind: 'saving' })
        try {
            const response = await fetch('/api/stats/playlists', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ source, timeRange }),
            })
            const data = await response.json().catch(() => ({}))

            if (response.status === 403 && data.code === 'needs_permission') {
                setStatus({ kind: 'needs-permission' })
            } else if (response.status === 401) {
                window.location.assign('/')
            } else if (!response.ok) {
                setStatus({ kind: 'error', message: data.message ?? 'Could not make the playlist.' })
            } else {
                setStatus({ kind: 'saved', url: data.url, count: data.count })
            }
        } catch {
            setStatus({ kind: 'error', message: 'Could not make the playlist.' })
        }
    }

    const buttonClass = size === 'small'
        ? 'cursor-pointer rounded-lg border border-[#FFF2E3]/20 px-3 py-1.5 text-xs transition-colors duration-200 hover:bg-white/10 disabled:cursor-default disabled:opacity-50'
        : 'cursor-pointer rounded-xl border border-[#FFF2E3]/25 px-4 py-2 text-sm transition-colors duration-200 hover:bg-white/10 disabled:cursor-default disabled:opacity-50'

    if (status.kind === 'saved') {
        return (
            <a
                href={status.url}
                target="_blank"
                rel="noreferrer"
                className={`${buttonClass} inline-flex items-center gap-1.5 border-[#1DB954]/60 text-[#FFF2E3]`}
            >
                <span aria-hidden="true">✓</span> Saved {status.count} songs · Open in Spotify
            </a>
        )
    }

    if (status.kind === 'needs-permission') {
        return (
            <span className="inline-flex flex-wrap items-center gap-2 text-xs text-[#D8BDD3]">
                Spotify needs your OK to make playlists.
                <button type="button" onClick={() => window.location.assign('/api/auth/login')} className={buttonClass}>
                    Log in again
                </button>
            </span>
        )
    }

    return (
        <span className="inline-flex flex-wrap items-center gap-2">
            <button type="button" onClick={save} disabled={disabled || status.kind === 'saving'} className={buttonClass}>
                {status.kind === 'saving' ? 'Saving…' : label}
            </button>
            {status.kind === 'error' && <span role="alert" className="text-xs text-[#D8BDD3]">{status.message}</span>}
        </span>
    )
}
