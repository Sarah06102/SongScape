import { useEffect, useState } from 'react'

// Remembers colors already worked out so each cover is only sampled once
const colorCache = new Map<string, string>()

// Converts RGB (0-255) to HSL (h in degrees, s and l from 0 to 1)
const rgbToHsl = (r: number, g: number, b: number) => {
    r /= 255
    g /= 255
    b /= 255
    const max = Math.max(r, g, b)
    const min = Math.min(r, g, b)
    const l = (max + min) / 2

    if (max === min) return { h: 0, s: 0, l }

    const d = max - min
    const s = l > 0.5 ? d / (2 - max - min) : d / (max + min)
    let h
    if (max === r) h = (g - b) / d + (g < b ? 6 : 0)
    else if (max === g) h = (b - r) / d + 2
    else h = (r - g) / d + 4

    return { h: h * 60, s, l }
}

// Finds the most vivid color in a cover, toned to sit well on the dark background
const sampleColor = (img: HTMLImageElement) => {
    const size = 24
    const canvas = document.createElement('canvas')
    canvas.width = size
    canvas.height = size

    const context = canvas.getContext('2d')
    if (!context) return null

    context.drawImage(img, 0, 0, size, size)
    const { data } = context.getImageData(0, 0, size, size)

    let totalR = 0
    let totalG = 0
    let totalB = 0
    let totalWeight = 0

    for (let i = 0; i < data.length; i += 4) {
        const r = data[i]
        const g = data[i + 1]
        const b = data[i + 2]
        const max = Math.max(r, g, b)
        const min = Math.min(r, g, b)

        // Skips near-black and near-white pixels, which would wash the color out
        if (max < 30 || min > 225) continue

        // Counts colorful pixels much more than grey ones
        const saturation = (max - min) / max
        const weight = saturation * saturation + 0.02

        totalR += r * weight
        totalG += g * weight
        totalB += b * weight
        totalWeight += weight
    }

    if (totalWeight === 0) return null

    const { h, s, l } = rgbToHsl(totalR / totalWeight, totalG / totalWeight, totalB / totalWeight)

    // Keeps the glow visible but never too bright or too grey
    const saturationPct = Math.round(Math.max(s, 0.35) * 100)
    const lightnessPct = Math.round(Math.min(Math.max(l, 0.35), 0.55) * 100)

    return `hsl(${Math.round(h)} ${saturationPct}% ${lightnessPct}%)`
}

// Returns the main color of an album cover, keeping the previous color until the new one is ready
export function useCoverColor(url: string | null | undefined) {
    const [lastColor, setLastColor] = useState<string | null>(null)

    useEffect(() => {
        if (!url || colorCache.has(url)) return

        let active = true
        const img = new Image()

        // Spotify's image server allows this, so the canvas can read the pixels
        img.crossOrigin = 'anonymous'
        img.onload = () => {
            try {
                const color = sampleColor(img)
                if (!color) return

                colorCache.set(url, color)
                if (active) setLastColor(color)
            } catch {
                // Leaves the default color if the image can't be read
            }
        }
        img.src = url

        return () => {
            active = false
        }
    }, [url])

    return (url && colorCache.get(url)) || lastColor
}
