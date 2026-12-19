import { useEffect, useRef, useState } from 'react'
import { useCoverColor } from '../hooks/useCoverColor'
import { drawRotationCard } from '../lib/rotationCard'
import type { Artist, Track } from '../types'

type ShareCardProps = {
    tracks: Track[]
    artists: Artist[]
    rangeLabel: string
}

const FILE_NAME = 'songscape-rotation.png'

// Button that makes a shareable image of your rotation, with a preview to download or share it
export default function ShareCard({ tracks, artists, rangeLabel }: ShareCardProps) {
    const dialogRef = useRef<HTMLDialogElement>(null)
    const [image, setImage] = useState<{ url: string; blob: Blob } | null>(null)
    const [making, setMaking] = useState(false)
    const [error, setError] = useState('')

    const accent = useCoverColor(tracks[0]?.cover) ?? '#5C2750'

    // Opens the preview once the image is ready
    useEffect(() => {
        if (image) dialogRef.current?.showModal()
    }, [image])

    const makeCard = async () => {
        setMaking(true)
        setError('')
        try {
            const blob = await drawRotationCard({ tracks, artists, rangeLabel, accent })
            setImage({ url: URL.createObjectURL(blob), blob })
        } catch (cardError) {
            console.error('Share card failed:', cardError)
            setError('Could not make your card. Try again.')
        } finally {
            setMaking(false)
        }
    }

    // Frees the image memory when the preview closes
    const handleClose = () => {
        if (image) URL.revokeObjectURL(image.url)
        setImage(null)
    }

    // Uses the phone's share sheet when the browser supports sharing images
    const file = image ? new File([image.blob], FILE_NAME, { type: 'image/png' }) : null
    const canShare = Boolean(file && navigator.canShare?.({ files: [file] }))

    const share = async () => {
        if (!file) return
        try {
            await navigator.share({ files: [file], title: 'My SongScape rotation' })
        } catch {
            // The user closed the share sheet
        }
    }

    return (
        <>
            <button
                type="button"
                onClick={makeCard}
                disabled={tracks.length === 0 || making}
                className="cursor-pointer rounded-xl border border-[#FFF2E3]/25 px-4 py-2 text-sm transition-colors duration-200 hover:bg-white/10 disabled:cursor-default disabled:opacity-50"
            >
                {making ? 'Making card…' : 'Share Stats'}
            </button>
            {error && <p role="alert" className="text-sm text-[#D8BDD3]">{error}</p>}

            <dialog
                ref={dialogRef}
                onClose={handleClose}
                className="m-auto max-h-[95dvh] rounded-2xl bg-[#32152F] p-5 text-[#FFF2E3] shadow-2xl backdrop:bg-black/70 backdrop:backdrop-blur-sm"
            >
                {image && (
                    <div className="flex flex-col items-center gap-4">
                        <img src={image.url} alt={`Your top tracks for the last ${rangeLabel}`} className="h-[70dvh] w-auto rounded-xl" />
                        <div className="flex gap-3">
                            <a
                                href={image.url}
                                download={FILE_NAME}
                                className="rounded-full bg-[#FFF0D8] px-5 py-2 text-sm font-semibold text-[#32152F] transition-colors hover:bg-amber-50"
                            >
                                Download
                            </a>
                            {canShare && (
                                <button type="button" onClick={share} className="cursor-pointer rounded-full border border-[#FFF2E3]/25 px-5 py-2 text-sm hover:bg-white/10">
                                    Share
                                </button>
                            )}
                            <button type="button" onClick={() => dialogRef.current?.close()} className="cursor-pointer rounded-full px-5 py-2 text-sm text-[#D8BDD3] hover:text-[#FFF2E3]">
                                Close
                            </button>
                        </div>
                    </div>
                )}
            </dialog>
        </>
    )
}
