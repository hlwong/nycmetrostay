import { Card, CardContent } from "@/components/ui/card"
import { cn } from "@/lib/utils"

type PropertyStatsBarProps = {
    rent: string
    beds: string
    sqft: number
    variant?: "card" | "bare"
}

export function PropertyStatsBar({
    rent,
    beds,
    sqft,
    variant = "card"
}: PropertyStatsBarProps) {
    const content = (
        <div className="grid grid-cols-3 divide-x divide-border/70">
            <div className="grid gap-0.5 px-3 py-2.5">
                <span className="text-[11px] uppercase tracking-wide text-muted-foreground">
                    Rent
                </span>
                <span className="text-sm font-medium tabular-nums">{rent}</span>
            </div>
            <div className="grid gap-0.5 px-3 py-2.5">
                <span className="text-[11px] uppercase tracking-wide text-muted-foreground">
                    Beds
                </span>
                <span className="text-sm font-medium">{beds}</span>
            </div>
            <div className="grid gap-0.5 px-3 py-2.5">
                <span className="text-[11px] uppercase tracking-wide text-muted-foreground">
                    Sqft
                </span>
                <span className="text-sm font-medium tabular-nums">{sqft}</span>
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
