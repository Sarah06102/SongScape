// Gray pulsing placeholder shown while data loads
export default function Skeleton({ className = '' }: { className?: string }) {
    return <span aria-hidden="true" className={`block animate-pulse rounded-lg bg-white/10 ${className}`} />
}
