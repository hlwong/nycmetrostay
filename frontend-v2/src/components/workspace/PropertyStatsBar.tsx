import { Card, CardContent } from "@/components/ui/card"
import { cn } from "@/lib/utils"

type PropertyStatsBarProps = {
    rent: string
    bedrooms: number
    sqft: number
    variant?: "card" | "bare"
}

function formatBedrooms(bedrooms: number): string {
    if (bedrooms === 0) return "Studio"
    if (bedrooms === 1) return "1 BR"
    return `${bedrooms} BR`
}

export function PropertyStatsBar({
    rent,
    bedrooms,
    sqft,
    variant = "card"
}: PropertyStatsBarProps) {
    const content = (
        <div className="grid grid-cols-3 divide-x divide-border/70">
            <div className="grid gap-0.5 px-3 py-2.5">
                <span className="text-[11px] text-muted-foreground uppercase tracking-wide">
                    Rent
                </span>
                <span className="font-medium text-sm tabular-nums">{rent}</span>
            </div>
            <div className="grid gap-0.5 px-3 py-2.5">
                <span className="text-[11px] text-muted-foreground uppercase tracking-wide">
                    Beds
                </span>
                <span className="font-medium text-sm">
                    {formatBedrooms(bedrooms)}
                </span>
            </div>
            <div className="grid gap-0.5 px-3 py-2.5">
                <span className="text-[11px] text-muted-foreground uppercase tracking-wide">
                    Sqft
                </span>
                <span className="font-medium text-sm tabular-nums">{sqft}</span>
            </div>
        </div>
    )

    if (variant === "bare") {
        return (
            <div
                className={cn(
                    "overflow-hidden rounded-4xl bg-card",
                    "shadow-none"
                )}
            >
                {content}
            </div>
        )
    }

    return (
        <Card
            className="overflow-hidden rounded-4xl border-border/70 bg-card shadow-none"
            size="sm"
        >
            <CardContent className="p-0">{content}</CardContent>
        </Card>
    )
}
