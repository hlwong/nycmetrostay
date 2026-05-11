import { Badge } from "@/components/ui/badge"
import { cn } from "@/lib/utils"

export type POICategoryCounts = Record<string, number>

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
        { pos: 30, h: 25, s: 85, l: 42 },
        { pos: 60, h: 50, s: 85, l: 36 },
        { pos: 100, h: 120, s: 70, l: 34 }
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

    return (
        <div className="relative size-8">
            <Badge
                className={cn(
                    "flex size-8 items-center justify-center rounded-full p-0 font-bold font-mono text-sm text-white shadow-md ring-1 ring-white/30",
                    selected && "ring-2 ring-primary ring-offset-1"
                )}
                style={{ backgroundColor: bgColor }}
            >
                {score}
            </Badge>
            {showAddress && address ? (
                <span className="absolute top-full left-1/2 mt-0.5 max-w-[80px] -translate-x-1/2 truncate whitespace-nowrap text-center text-[9px] text-foreground/70">
                    {address}
                </span>
            ) : null}
            {plusIndicatorVisible ? (
                <button
                    type="button"
                    onClick={onPlusClick}
                    className={cn(
                        "absolute -top-1 -right-1 flex size-4 items-center justify-center rounded-full bg-primary font-bold text-[10px] text-primary-foreground leading-none shadow-sm",
                        onPlusClick && "cursor-pointer hover:opacity-80"
                    )}
                >
                    +
                </button>
            ) : null}
        </div>
    )
}
