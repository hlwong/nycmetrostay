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
    const hue = Math.round((score / 100) * 120)
    const bgColor = `hsl(${hue}, 70%, 45%)`

    const showAddress = zoom > 12
    const isHighZoom = zoom >= 13

    return (
        <div className="relative flex flex-col items-center">
            <Badge
                className={cn(
                    "size-8 rounded-full p-0 font-mono text-sm font-bold text-white shadow-md ring-1 ring-white/30",
                    selected && "ring-2 ring-offset-1 ring-primary"
                )}
                style={{ backgroundColor: bgColor }}
            >
                {score}
            </Badge>
            {showAddress && address ? (
                <span className="mt-0.5 block max-w-[80px] truncate text-center text-[9px] text-foreground/70">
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
