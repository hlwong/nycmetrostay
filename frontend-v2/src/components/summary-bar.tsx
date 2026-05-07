import { ArrowsOutSimple } from "@phosphor-icons/react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"

interface SummaryBarProps {
    listCount: number
    compareCount: number
    onExpand: () => void
}

export function SummaryBar({
    listCount,
    compareCount,
    onExpand
}: SummaryBarProps) {
    return (
        <div className="flex h-full flex-col border-r bg-card px-3 py-2">
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                    <span className="text-[11px] text-muted-foreground uppercase tracking-wide">
                        Table
                    </span>
                    <Badge variant="secondary" className="text-[10px]">
                        {listCount} listings
                    </Badge>
                    {compareCount > 0 && (
                        <Badge variant="outline" className="text-[10px]">
                            {compareCount}/3 compared
                        </Badge>
                    )}
                </div>
                <Button
                    variant="ghost"
                    size="xs"
                    className="h-6 px-2"
                    onClick={onExpand}
                    aria-label="Expand table"
                >
                    <ArrowsOutSimple className="size-3" />
                    Expand
                </Button>
            </div>
        </div>
    )
}
