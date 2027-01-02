// "just now", "12 min ago", "3 hr ago", "yesterday", "Dec 20"
export const timeAgo = (iso: string, now = Date.now()) => {
    const minutes = Math.round((now - new Date(iso).getTime()) / 60_000)
    if (minutes < 1) return 'just now'
    if (minutes < 60) return `${minutes} min ago`
    const hours = Math.round(minutes / 60)
    if (hours < 24) return `${hours} hr ago`
    if (hours < 48) return 'yesterday'
    return new Date(iso).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
}

// "2:14 PM"
export const clockTime = (iso: string) =>
    new Date(iso).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })
