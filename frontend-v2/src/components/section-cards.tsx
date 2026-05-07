import { Badge } from "@/components/ui/badge"
import { Card, CardContent } from "@/components/ui/card"
import { Separator } from "@/components/ui/separator"
import {
    Tooltip,
    TooltipContent,
    TooltipTrigger
} from "@/components/ui/tooltip"

type SectionCardsProps = {
    totalListings: number
    medianRent: string
    bestScore: number
    selectedApartment: string
}

export function SectionCards({
    totalListings,
    medianRent,
    bestScore,
    selectedApartment
}: SectionCardsProps) {
    return (
        <div className="grid grid-cols-1 gap-4 xl:grid-cols-[1.05fr_0.95fr]">
            <Card
                className="border-border/70 bg-card/70 shadow-sm xl:col-span-2"
                size="sm"
            >
                <CardContent className="flex flex-wrap items-center gap-x-6 gap-y-3 px-4 py-3">
                    <div className="flex items-center gap-3">
                        <Tooltip>
                            <TooltipTrigger asChild>
                                <div className="grid gap-0.5">
                                    <span className="text-[11px] text-muted-foreground uppercase tracking-wide">
                                        Listings
                                    </span>
                                    <span className="font-semibold text-sm tabular-nums">
                                        {totalListings}
                                    </span>
                                </div>
                            </TooltipTrigger>
                            <TooltipContent side="bottom">
                                Number of apartments in the current workspace
                            </TooltipContent>
                        </Tooltip>
                    </div>

                    <Separator
                        orientation="vertical"
                        className="hidden h-8 sm:block"
                    />

                    <div className="flex items-center gap-3">
                        <Tooltip>
                            <TooltipTrigger asChild>
                                <div className="grid gap-0.5">
                                    <span className="text-[11px] text-muted-foreground uppercase tracking-wide">
                                        Median rent
                                    </span>
                                    <span className="font-semibold text-sm tabular-nums">
                                        {medianRent}
                                    </span>
                                </div>
                            </TooltipTrigger>
                            <TooltipContent side="bottom">
                                Midpoint rent across all listings
                            </TooltipContent>
                        </Tooltip>
                    </div>

                    <Separator
                        orientation="vertical"
                        className="hidden h-8 sm:block"
                    />

                    <div className="flex items-center gap-3">
                        <div className="grid gap-0.5">
                            <span className="text-[11px] text-muted-foreground uppercase tracking-wide">
                                Best score
                            </span>
                            <span className="font-semibold text-sm tabular-nums">
                                {bestScore}
                            </span>
                        </div>
                    </div>

                    <Separator
                        orientation="vertical"
                        className="hidden h-8 sm:block"
                    />

                    <div className="flex min-w-0 items-center gap-3">
                        <Tooltip>
                            <TooltipTrigger asChild>
                                <div className="grid gap-0.5">
                                    <span className="text-[11px] text-muted-foreground uppercase tracking-wide">
                                        Selected
                                    </span>
                                    <span className="truncate font-semibold text-sm">
                                        {selectedApartment}
                                    </span>
                                </div>
                            </TooltipTrigger>
                            <TooltipContent side="bottom">
                                Currently selected apartment (click a pin or
                                table row to change)
                            </TooltipContent>
                        </Tooltip>
                    </div>

                    <Separator
                        orientation="vertical"
                        className="hidden h-8 sm:block"
                    />

                    <div className="flex items-center gap-3">
                        <div className="grid gap-0.5">
                            <span className="text-[11px] text-muted-foreground uppercase tracking-wide">
                                Workspace status
                            </span>
                            <span className="font-semibold text-sm">
                                Cache-first
                            </span>
                        </div>
                        <Badge variant="secondary" className="shrink-0">
                            Active
                        </Badge>
                    </div>
                </CardContent>
            </Card>
        </div>
    )
}
