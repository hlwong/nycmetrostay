import { CircleHelp } from "lucide-react"
import { Button } from "@/components/ui/button"
import {
    Popover,
    PopoverContent,
    PopoverTrigger
} from "@/components/ui/popover"
import { Separator } from "@/components/ui/separator"

export function HelpPopover() {
    return (
        <Popover>
            <PopoverTrigger asChild>
                <Button variant="ghost" size="icon" className="size-8">
                    <CircleHelp className="size-4" />
                </Button>
            </PopoverTrigger>
            <PopoverContent align="end" sideOffset={8} className="w-80">
                <div className="flex flex-col gap-3 text-sm">
                    <div>
                        <h4 className="font-medium text-muted-foreground text-xs uppercase tracking-wide">
                            Filter & Sort
                        </h4>
                        <p className="mt-0.5 text-muted-foreground">
                            Use the bar above the map to search, sort, filter by
                            bedrooms, and set a price range. Click{" "}
                            <strong>Filters</strong> for more options.
                        </p>
                    </div>

                    <Separator />

                    <div>
                        <h4 className="font-medium text-muted-foreground text-xs uppercase tracking-wide">
                            Map
                        </h4>
                        <p className="mt-0.5 text-muted-foreground">
                            Pins show apartment scores. Click for details,
                            double-click to open the full view. Toggle POI
                            layers in the top-right corner.
                        </p>
                    </div>

                    <Separator />

                    <div>
                        <h4 className="font-medium text-muted-foreground text-xs uppercase tracking-wide">
                            Table
                        </h4>
                        <p className="mt-0.5 text-muted-foreground">
                            Click a row to select, double-click to open details.
                            Check up to 3 apartments and click{" "}
                            <strong>Compare</strong>. Click column headers to
                            sort.
                        </p>
                    </div>

                    <Separator />

                    <div>
                        <h4 className="font-medium text-muted-foreground text-xs uppercase tracking-wide">
                            Scoring
                        </h4>
                        <p className="mt-0.5 text-muted-foreground">
                            <strong>Search Fit Score</strong> (0–100) combines
                            location fit (commute, transit, walkable essentials)
                            and apartment spec fit (rent, size, amenities vs.
                            your preferences). After touring, add a{" "}
                            <strong>Review Adjustment</strong> for a Final
                            Decision Score. Configure weights in the Scoring
                            sheet from the sidebar.
                        </p>
                    </div>
                </div>
            </PopoverContent>
        </Popover>
    )
}
