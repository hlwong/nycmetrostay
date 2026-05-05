import { AnimatedCircularProgressBar } from "@/components/ui/animated-circular-progress-bar"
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
    const gaugeColor = `hsl(${hue}, 70%, 55%)`

    const showAddress = zoom > 12
    const isHighZoom = zoom >= 13

    return (
        <div className="relative">
            <AnimatedCircularProgressBar
                max={100}
                min={0}
                value={score}
                gaugePrimaryColor={gaugeColor}
                gaugeSecondaryColor="rgba(128, 128, 128, 0.15)"
                className={cn(
                    "size-7 -m-[9px]",
                    selected && "ring-2 ring-offset-1 ring-primary"
                )}
            />
            {showAddress && address ? (
                <span className="block text-[9px] mt-0.5 truncate max-w-[80px] text-center whitespace-nowrap overflow-hidden text-foreground/70">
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
