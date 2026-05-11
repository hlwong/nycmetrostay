const POI_COLORS: Record<string, string> = {
    subway: "#3b82f6",
    transit: "#3b82f6",
    train: "#3b82f6",
    bus: "#3b82f6",
    dining: "#f97316",
    restaurant: "#f97316",
    shopping: "#a855f7",
    supermarket: "#a855f7",
    pharmacy: "#06b6d4",
    park: "#22c55e",
    parks: "#22c55e",
    hospital: "#ef4444",
    healthcare: "#ef4444"
}

const CATEGORY_LABELS: Record<string, string> = {
    transit: "Transit",
    subway: "Transit",
    train: "Transit",
    bus: "Transit",
    dining: "Dining",
    restaurant: "Dining",
    shopping: "Shopping",
    supermarket: "Shopping",
    parks: "Parks",
    park: "Parks",
    healthcare: "Health",
    hospital: "Health",
    pharmacy: "Pharmacy"
}

const CATEGORIES = [
    "transit",
    "dining",
    "shopping",
    "parks",
    "healthcare",
    "pharmacy"
] as const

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
