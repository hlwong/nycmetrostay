import { Compass, MapPin } from "@phosphor-icons/react"
import { toast } from "sonner"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
    Card,
    CardContent,
    CardDescription,
    CardFooter,
    CardHeader,
    CardTitle
} from "@/components/ui/card"
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle
} from "@/components/ui/dialog"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Separator } from "@/components/ui/separator"
import { PropertyStatsBar } from "@/components/workspace/PropertyStatsBar"
import type { Apartment } from "@/types"
import {
    buildApartmentMapsUrl,
    buildCommuteMapsUrl
} from "@/utils/google-maps-url"

function extractBorough(addressNormalized: string): string {
    const boroughs = [
        "Manhattan",
        "Brooklyn",
        "Queens",
        "Bronx",
        "Staten Island"
    ]
    for (const b of boroughs) {
        if (addressNormalized?.includes(b)) return b
    }
    return ""
}

type ApartmentDetailsDialogProps = {
    open: boolean
    apartment: Apartment | null
    onOpenChange: (open: boolean) => void
    onFocusApartment: (id: number) => void
    commuteDestination?: string
}

function formatRent(value: number) {
    return new Intl.NumberFormat("en-US", {
        style: "currency",
        currency: "USD",
        maximumFractionDigits: 0
    }).format(value)
}

export function ApartmentDetailsDialog({
    open,
    apartment,
    onOpenChange,
    onFocusApartment,
    commuteDestination
}: ApartmentDetailsDialogProps) {
    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent
                showCloseButton={false}
                className="flex h-[88vh] w-[min(92vw,60rem)] max-w-[min(92vw,60rem)] flex-col gap-0 overflow-hidden rounded-4xl p-0 sm:max-w-[min(92vw,60rem)]"
            >
                <div className="px-6 py-5">
                    <DialogHeader className="gap-2">
                        <DialogTitle>Apartment details</DialogTitle>
                        <DialogDescription>
                            Read-only drilldown from the datatable. Double-click
                            a row to open this view.
                        </DialogDescription>
                    </DialogHeader>

                    <div className="mt-4 flex flex-wrap items-center gap-2">
                        <Badge variant="secondary">Read only</Badge>
                        <Badge variant="outline">Map linked</Badge>
                    </div>
                </div>

                {apartment ? (
                    <div className="min-h-0 flex-1 px-4 pb-4">
                        <ScrollArea className="h-full">
                            <div className="grid gap-4 p-2 sm:p-4">
                                <Card
                                    className="rounded-4xl border-border/70 bg-card shadow-sm"
                                    size="sm"
                                >
                                    <CardHeader className="border-b">
                                        <div className="flex items-start justify-between gap-3">
                                            <div className="min-w-0 space-y-1">
                                                <CardDescription>
                                                    {extractBorough(
                                                        apartment.addressNormalized
                                                    )}
                                                </CardDescription>
                                                <CardTitle className="truncate text-2xl">
                                                    {apartment.addressInput}
                                                </CardTitle>
                                            </div>
                                            <Badge variant="default">
                                                {apartment.workflowStatus}
                                            </Badge>
                                        </div>
                                        <CardDescription>
                                            {apartment.computed
                                                ?.nearestSubwayMinutes ?? "—"}
                                            m subway{" · "}
                                            {apartment.computed
                                                ?.commuteMinutes ?? "—"}
                                            m commute
                                        </CardDescription>
                                    </CardHeader>
                                    <CardContent className="grid gap-4 p-4">
                                        <PropertyStatsBar
                                            rent={formatRent(apartment.rent)}
                                            bedrooms={apartment.bedrooms}
                                            sqft={apartment.squareFeet}
                                        />

                                        <div className="grid gap-2 text-sm">
                                            <div className="flex items-center justify-between gap-3">
                                                <span className="text-muted-foreground">
                                                    Score
                                                </span>
                                                <Badge variant="secondary">
                                                    {apartment.searchFitScore}
                                                </Badge>
                                            </div>
                                            <Separator />
                                            <div className="grid gap-1.5">
                                                <span className="text-muted-foreground">
                                                    Why it stands out
                                                </span>
                                                <p className="text-foreground/90 text-sm leading-6">
                                                    {apartment.shortNote}
                                                </p>
                                            </div>
                                        </div>

                                        <div className="grid gap-2">
                                            <span className="text-muted-foreground text-sm">
                                                Amenities
                                            </span>
                                            <div className="flex flex-wrap gap-2">
                                                {[
                                                    apartment.elevator === "yes"
                                                        ? "Elevator"
                                                        : null,
                                                    apartment.laundry !== "none"
                                                        ? "Laundry"
                                                        : null,
                                                    apartment.doorman === "yes"
                                                        ? "Doorman"
                                                        : null,
                                                    apartment.dishwasher ===
                                                    "yes"
                                                        ? "Dishwasher"
                                                        : null
                                                ]
                                                    .filter(Boolean)
                                                    .map(amenity => (
                                                        <Badge
                                                            key={amenity}
                                                            variant="outline"
                                                        >
                                                            {amenity}
                                                        </Badge>
                                                    ))}
                                            </div>
                                        </div>
                                    </CardContent>
                                    <CardFooter className="border-t px-4 py-3">
                                        <div className="flex w-full flex-col gap-2 sm:flex-row sm:justify-end">
                                            <Button
                                                variant="outline"
                                                size="sm"
                                                onClick={() =>
                                                    onFocusApartment(
                                                        apartment.id
                                                    )
                                                }
                                            >
                                                Focus this apartment
                                            </Button>
                                            <Button
                                                variant="outline"
                                                size="sm"
                                                onClick={() => {
                                                    const url =
                                                        buildApartmentMapsUrl(
                                                            apartment
                                                        )
                                                    if (url)
                                                        window.open(
                                                            url,
                                                            "_blank",
                                                            "noopener,noreferrer"
                                                        )
                                                }}
                                            >
                                                <MapPin className="mr-1.5 size-3.5" />
                                                Open in Google Maps
                                            </Button>
                                            <Button
                                                variant="outline"
                                                size="sm"
                                                onClick={() => {
                                                    const url =
                                                        buildCommuteMapsUrl(
                                                            apartment,
                                                            commuteDestination
                                                        )
                                                    if (url)
                                                        window.open(
                                                            url,
                                                            "_blank",
                                                            "noopener,noreferrer"
                                                        )
                                                    else
                                                        toast.error(
                                                            "No commute destination configured. Set one in Scoring Config."
                                                        )
                                                }}
                                            >
                                                <Compass className="mr-1.5 size-3.5" />
                                                Commute in Google Maps
                                            </Button>
                                        </div>
                                    </CardFooter>
                                </Card>
                            </div>
                        </ScrollArea>
                    </div>
                ) : null}

                <DialogFooter className="border-t px-6 py-4">
                    <div className="flex w-full items-center justify-end gap-3">
                        <Button
                            variant="outline"
                            size="sm"
                            onClick={() => onOpenChange(false)}
                        >
                            Close
                        </Button>
                    </div>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    )
}
