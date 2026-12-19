import type { Artist, Track } from '../types'

// Story-sized image (9:16), the shape Instagram and TikTok stories use
const WIDTH = 1080
const HEIGHT = 1920
const PADDING = 90

const CREAM = '#FFF2E3'
const LILAC = '#D8BDD3'
const PLUM = '#32152F'
const SANS = 'system-ui, -apple-system, "Segoe UI", sans-serif'

type CardData = {
    tracks: Track[]
    artists: Artist[]
    rangeLabel: string
    accent: string
}

// Loads a cover so the canvas can draw it (Spotify's image server allows this)
const loadImage = (url: string) =>
    new Promise<HTMLImageElement | null>(resolve => {
        if (!url) return resolve(null)
        const img = new Image()
        img.crossOrigin = 'anonymous'
        img.onload = () => resolve(img)
        img.onerror = () => resolve(null)
        img.src = url
    })

// Shortens text with "…" until it fits the given width
const fitText = (ctx: CanvasRenderingContext2D, text: string, maxWidth: number) => {
    if (ctx.measureText(text).width <= maxWidth) return text

    let shortened = text
    while (shortened.length > 0 && ctx.measureText(`${shortened}…`).width > maxWidth) {
        shortened = shortened.slice(0, -1)
    }
    return `${shortened.trimEnd()}…`
}

// Splits names into lines that fit, keeping each name whole; shortens the last line if needed
const wrapNames = (ctx: CanvasRenderingContext2D, names: string[], separator: string, maxWidth: number, maxLines: number) => {
    const lines: string[] = []
    let current = ''

    for (const name of names) {
        const candidate = current ? `${current}${separator}${name}` : name
        if (ctx.measureText(candidate).width <= maxWidth || !current) {
            current = candidate
        } else {
            lines.push(current)
            current = name
        }
    }
    if (current) lines.push(current)

    // Joins anything past the line limit onto the last line, then cuts it off with "…"
    if (lines.length > maxLines) {
        const last = lines.slice(maxLines - 1).join(separator)
        lines.length = maxLines - 1
        lines.push(last)
    }
    return lines.map(line => fitText(ctx, line, maxWidth))
}

// Draws a cover with rounded corners, or a plain tile if it didn't load
const drawCover = (ctx: CanvasRenderingContext2D, img: HTMLImageElement | null, x: number, y: number, size: number, radius: number) => {
    ctx.save()
    ctx.beginPath()
    ctx.roundRect(x, y, size, size, radius)
    ctx.clip()
    if (img) {
        ctx.drawImage(img, x, y, size, size)
    } else {
        ctx.fillStyle = '#4B2446'
        ctx.fillRect(x, y, size, size)
    }
    ctx.restore()
}

// Draws the rotation card and returns it as a PNG
export async function drawRotationCard({ tracks, artists, rangeLabel, accent }: CardData) {
    const canvas = document.createElement('canvas')
    canvas.width = WIDTH
    canvas.height = HEIGHT

    const ctx = canvas.getContext('2d')
    if (!ctx) throw new Error('Canvas is not supported.')

    // Waits for the Playfair font so the headings use it; draws with a fallback font if it can't load
    await document.fonts.load('700 100px Playfair').catch(() => {})

    const topFive = tracks.slice(0, 5)
    const covers = await Promise.all(topFive.map(track => loadImage(track.cover)))

    // Background with a glow in the top track's color
    ctx.fillStyle = PLUM
    ctx.fillRect(0, 0, WIDTH, HEIGHT)

    const glow = ctx.createRadialGradient(WIDTH / 2, 620, 0, WIDTH / 2, 620, 900)
    try {
        glow.addColorStop(0, accent)
    } catch {
        // Uses the default purple if the browser can't read the color
        glow.addColorStop(0, '#5C2750')
    }
    glow.addColorStop(1, 'rgba(50, 21, 47, 0)')
    ctx.globalAlpha = 0.45
    ctx.fillStyle = glow
    ctx.fillRect(0, 0, WIDTH, HEIGHT)
    ctx.globalAlpha = 1

    // Header: logo on the left, time range on the right
    ctx.textBaseline = 'alphabetic'
    ctx.fillStyle = CREAM
    ctx.font = '700 48px Playfair, Georgia, serif'
    ctx.textAlign = 'left'
    ctx.fillText('SongScape', PADDING, 150)

    ctx.fillStyle = LILAC
    ctx.font = `500 32px ${SANS}`
    ctx.textAlign = 'right'
    ctx.fillText(`Last ${rangeLabel}`, WIDTH - PADDING, 150)

    // Title
    ctx.fillStyle = CREAM
    ctx.font = '700 110px Playfair, Georgia, serif'
    ctx.textAlign = 'left'
    ctx.fillText('My Rotation', PADDING, 290)

    // #1 track: big cover with a shadow
    const [first] = topFive
    if (first) {
        const coverSize = 520
        const coverX = (WIDTH - coverSize) / 2
        const coverY = 360

        ctx.save()
        ctx.shadowColor = 'rgba(0, 0, 0, 0.5)'
        ctx.shadowBlur = 60
        ctx.shadowOffsetY = 24
        ctx.fillStyle = PLUM
        ctx.beginPath()
        ctx.roundRect(coverX, coverY, coverSize, coverSize, 28)
        ctx.fill()
        ctx.restore()
        drawCover(ctx, covers[0], coverX, coverY, coverSize, 28)

        ctx.textAlign = 'center'
        ctx.fillStyle = LILAC
        ctx.font = `600 30px ${SANS}`
        ctx.fillText('#1', WIDTH / 2, 950)

        ctx.fillStyle = CREAM
        ctx.font = '700 72px Playfair, Georgia, serif'
        ctx.fillText(fitText(ctx, first.title, WIDTH - PADDING * 2), WIDTH / 2, 1030)

        ctx.fillStyle = LILAC
        ctx.font = `400 38px ${SANS}`
        ctx.fillText(fitText(ctx, first.artist, WIDTH - PADDING * 2), WIDTH / 2, 1088)
    }

    // #2 to #5 as rows
    const rowTop = 1170
    const rowHeight = 120
    const rowCover = 96
    topFive.slice(1).forEach((track, i) => {
        const y = rowTop + i * rowHeight
        const textX = PADDING + 70 + rowCover + 30
        const textWidth = WIDTH - PADDING - textX

        ctx.textAlign = 'left'
        ctx.fillStyle = LILAC
        ctx.font = `600 34px ${SANS}`
        ctx.fillText(String(i + 2), PADDING, y + 60)

        drawCover(ctx, covers[i + 1], PADDING + 70, y, rowCover, 14)

        ctx.fillStyle = CREAM
        ctx.font = `600 40px ${SANS}`
        ctx.fillText(fitText(ctx, track.title, textWidth), textX, y + 44)

        ctx.fillStyle = LILAC
        ctx.font = `400 32px ${SANS}`
        ctx.fillText(fitText(ctx, track.artist, textWidth), textX, y + 88)
    })

    // Footer: top artists
    if (artists.length > 0) {
        ctx.textAlign = 'left'
        ctx.fillStyle = 'rgba(255, 242, 227, 0.2)'
        ctx.fillRect(PADDING, 1670, WIDTH - PADDING * 2, 2)

        ctx.fillStyle = LILAC
        ctx.font = `600 28px ${SANS}`
        ctx.fillText('TOP ARTISTS', PADDING, 1730)

        // Wraps onto a second line instead of cutting names off
        ctx.fillStyle = CREAM
        ctx.font = `500 34px ${SANS}`
        const lines = wrapNames(ctx, artists.map(artist => artist.name), '  ·  ', WIDTH - PADDING * 2, 2)
        lines.forEach((line, i) => ctx.fillText(line, PADDING, 1782 + i * 48))
    }

    return new Promise<Blob>((resolve, reject) => {
        canvas.toBlob(blob => (blob ? resolve(blob) : reject(new Error('Could not create the image.'))), 'image/png')
    })
}
