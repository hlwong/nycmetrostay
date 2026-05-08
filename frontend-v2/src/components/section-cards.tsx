import { Card, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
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
        <div className="min-w-0 flex-1 *:data-[slot=card]:bg-gradient-to-t *:data-[slot=card]:from-primary/5 *:data-[slot=card]:to-card">
            <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
                {/* Listings card */}
                <Card className="@container/card">
                    <CardHeader>
                        <span className="text-[11px] text-muted-foreground uppercase tracking-wide">
                            Listings
                        </span>
                        <CardTitle className="font-semibold @[250px]/card:text-3xl text-2xl tabular-nums">
                            {totalListings}
                        </CardTitle>
                    </CardHeader>
                    <CardFooter className="flex-col items-start gap-1 text-sm">
                        <div className="text-muted-foreground">
                            Apartments in the current workspace
                        </div>
                    </CardFooter>
                </Card>

                {/* Median Rent card */}
                <Tooltip>
                    <TooltipTrigger asChild>
                        <Card className="@container/card cursor-default">
                            <CardHeader>
                                <span className="text-[11px] text-muted-foreground uppercase tracking-wide">
                                    Median rent
                                </span>
                                <CardTitle className="font-semibold @[250px]/card:text-3xl text-2xl tabular-nums">
                                    {medianRent}
                                </CardTitle>
                            </CardHeader>
                            <CardFooter className="flex-col items-start gap-1 text-sm">
                                <div className="text-muted-foreground">
                                    Midpoint rent across all listings
                                </div>
                            </CardFooter>
                        </Card>
                    </TooltipTrigger>
                    <TooltipContent side="bottom">
                        Midpoint rent across all listings
                    </TooltipContent>
                </Tooltip>

                {/* Best Score card */}
                <Card className="@container/card">
                    <CardHeader>
                        <span className="text-[11px] text-muted-foreground uppercase tracking-wide">
                            Best score
                        </span>
                        <CardTitle className="font-semibold @[250px]/card:text-3xl text-2xl tabular-nums">
                            {bestScore}
                        </CardTitle>
                    </CardHeader>
                    <CardFooter className="flex-col items-start gap-1 text-sm">
                        <div className="text-muted-foreground">
                            Highest search fit score in results
                        </div>
                    </CardFooter>
                </Card>

                {/* Selected apartment card */}
                <Tooltip>
                    <TooltipTrigger asChild>
                        <Card className="@container/card cursor-default">
                            <CardHeader>
                                <span className="text-[11px] text-muted-foreground uppercase tracking-wide">
                                    Selected
                                </span>
                                <CardTitle className="truncate font-semibold @[250px]/card:text-3xl text-2xl">
                                    {selectedApartment || (
                                        <span className="text-muted-foreground">
                                            No apartment selected
                                        </span>
                                    )}
                                </CardTitle>
                            </CardHeader>
                            <CardFooter className="flex-col items-start gap-1 text-sm">
                                <div className="text-muted-foreground">
                                    Currently selected apartment
                                </div>
                            </CardFooter>
                        </Card>
                    </TooltipTrigger>
                    <TooltipContent side="bottom">
                        Click a pin or table row to select an apartment
                    </TooltipContent>
                </Tooltip>
            </div>
        </div>
    )
}
