import type { POICategory } from "@/types"

const POI_COLORS: Record<POICategory, string> = {
    transit: "#3b82f6",
    dining: "#f97316",
    shopping: "#a855f7",
    parks: "#22c55e",
    healthcare: "#ef4444"
}

const CATEGORY_LABELS: Record<POICategory, string> = {
    transit: "Transit",
    dining: "Dining",
    shopping: "Shopping",
    parks: "Parks",
    healthcare: "Health"
}

const CATEGORIES: POICategory[] = [
    "transit",
    "dining",
    "shopping",
    "parks",
    "healthcare"
]

export function POILegend() {
    return (
        <div className="flex flex-col gap-1 rounded-md bg-popover/90 p-2 text-xs shadow-sm backdrop-blur-sm">
            {CATEGORIES.map(cat => (
                <div key={cat} className="flex items-center gap-1.5">
                    <div
                        className="size-2.5 shrink-0 rounded-full"
                        style={{ backgroundColor: POI_COLORS[cat] }}
                    />
                    <span className="text-foreground/70 leading-none">
                        {CATEGORY_LABELS[cat]}
                    </span>
                </div>
            ))}
        </div>
    )
}
