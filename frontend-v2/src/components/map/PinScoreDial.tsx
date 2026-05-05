import { Badge } from "@/components/ui/badge"
import { cn } from "@/lib/utils"

interface PinScoreDialProps {
    score: number
    selected?: boolean
    zoom?: number
    address?: string
    plusIndicatorVisible?: boolean
    onPlusClick?: () => void
}

export function PinScoreDial({
    score,
    selected = false,
    zoom = 15,
    address,
    plusIndicatorVisible = false,
    onPlusClick
}: PinScoreDialProps) {
    // Interpolate color along red → orange → yellow → green based on score
    const stops = [
        { pos: 0, h: 0, s: 80, l: 55 },
        { pos: 30, h: 25, s: 85, l: 55 },
        { pos: 60, h: 50, s: 85, l: 48 },
        { pos: 100, h: 120, s: 70, l: 42 }
    ]
    const clamped = Math.max(0, Math.min(100, score))
    let lower = stops[0]
    let upper = stops[stops.length - 1]
    for (let i = 0; i < stops.length - 1; i++) {
        if (clamped >= stops[i].pos && clamped <= stops[i + 1].pos) {
            lower = stops[i]
            upper = stops[i + 1]
            break
        }
    }
    const range = upper.pos - lower.pos
    const t = range === 0 ? 0 : (clamped - lower.pos) / range
    const h = Math.round(lower.h + (upper.h - lower.h) * t)
    const s = Math.round(lower.s + (upper.s - lower.s) * t)
    const l = Math.round(lower.l + (upper.l - lower.l) * t)
    const bgColor = `hsl(${h}, ${s}%, ${l}%)`

    const showAddress = zoom > 14
    const isHighZoom = zoom >= 13

    return (
        <div className="relative size-8">
            <Badge
                className={cn(
                    "flex size-8 items-center justify-center rounded-full p-0 font-mono text-sm font-bold text-white shadow-md ring-1 ring-white/30",
                    selected && "ring-2 ring-offset-1 ring-primary"
                )}
                style={{ backgroundColor: bgColor }}
            >
                {score}
            </Badge>
            {showAddress && address ? (
                <span className="absolute left-1/2 top-full mt-0.5 -translate-x-1/2 max-w-[80px] truncate text-center text-[9px] text-foreground/70 whitespace-nowrap">
                    {address}
                </span>
            ) : null}
            {plusIndicatorVisible && isHighZoom ? (
                <button
                    type="button"
                    onClick={onPlusClick}
                    className={cn(
                        "absolute -top-1 -right-1 flex size-4 items-center justify-center rounded-full bg-primary text-[10px] font-bold leading-none text-primary-foreground shadow-sm",
                        onPlusClick && "cursor-pointer hover:opacity-80"
                    )}
                >
                    +
                </button>
            ) : null}
        </div>
    )
}
