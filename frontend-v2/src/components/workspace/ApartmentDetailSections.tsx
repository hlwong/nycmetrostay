import { Badge } from "@/components/ui/badge"

export function TagList({
    label,
    tags,
    variant
}: {
    label: string
    tags: unknown[]
    variant: "emerald" | "amber"
}) {
    if (!tags?.length) return null

    const variantStyles = {
        emerald:
            "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-300",
        amber: "bg-amber-50 text-amber-800 dark:bg-amber-900/20 dark:text-amber-300"
    }

    return (
        <div className="grid gap-1.5">
            <span className="text-muted-foreground text-sm">{label}</span>
            <div className="flex flex-wrap gap-1.5">
                {tags.map(tag => (
                    <Badge
                        key={String(tag)}
                        variant="default"
                        className={variantStyles[variant]}
                    >
                        {typeof tag === "string" ? tag : String(tag)}
                    </Badge>
                ))}
            </div>
        </div>
    )
}

export function RatingBadge({
    label,
    value
}: {
    label: string
    value: number | null
}) {
    if (value == null) return null

    return (
        <div className="flex items-center justify-between gap-2 rounded-md bg-muted/50 px-3 py-1.5">
            <span className="text-muted-foreground text-xs">{label}</span>
            <span className="font-medium">{value}/5</span>
        </div>
    )
}
