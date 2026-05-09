import { useMemo } from "react"
import { Badge } from "@/components/ui/badge"
import { cn } from "@/lib/utils"

const POI_RING_COLORS: Record<string, string> = {
    transit: "#3b82f6",
    dining: "#f97316",
    shopping: "#a855f7",
    parks: "#22c55e",
    health: "#ef4444",
    pharmacy: "#06b6d4"
}

const POI_RING_ORDER = [
    "transit",
    "dining",
    "shopping",
    "parks",
    "health",
    "pharmacy"
] as const

export type POICategoryCounts = Record<string, number>

/** Position a dot on a ring of given radius at the specified angle (0 = top, clockwise). */
function ringOffset(index: number, total: number, radius: number) {
    const angle = (index / total) * 2 * Math.PI - Math.PI / 2
    return {
        x: Math.round(radius * Math.cos(angle)),
        y: Math.round(radius * Math.sin(angle))
    }
}

interface PinScoreDialProps {
    score: number
    selected?: boolean
    zoom?: number
    address?: string
    plusIndicatorVisible?: boolean
    onPlusClick?: () => void
    /** POI category → count within the current radius tier. Empty/omitted = no ring. */
    poiCategories?: POICategoryCounts
}

export function PinScoreDial({
    score,
    selected = false,
    zoom = 15,
    address,
    plusIndicatorVisible = false,
    onPlusClick,
    poiCategories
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
    const isHighZoom = zoom >= 14

    // POI density ring — colored dots around the pin for categories with data
    const activeRingCategories = useMemo(() => {
        if (!isHighZoom || !poiCategories) return []
        return POI_RING_ORDER.filter(cat => (poiCategories[cat] ?? 0) > 0)
    }, [isHighZoom, poiCategories])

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
            {plusIndicatorVisible && isHighZoom ? (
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
            {/* POI density ring — colored dots around the pin perimeter */}
            {activeRingCategories.map((cat, i) => {
                const offset = ringOffset(i, activeRingCategories.length, 17)
                return (
                    <span
                        key={cat}
                        className="absolute size-1.5 rounded-full ring-1 ring-white/60"
                        style={{
                            backgroundColor: POI_RING_COLORS[cat],
                            left: `calc(50% + ${offset.x}px)`,
                            top: `calc(50% + ${offset.y}px)`
                        }}
                    />
                )
            })}
        </div>
    )
}
