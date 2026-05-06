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

type CompareSheetProps = {
    open: boolean
    onOpenChange: (open: boolean) => void
    apartments: Apartment[]
    onSelectApartment: (id: number) => void
}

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

function formatRent(value: number) {
    return new Intl.NumberFormat("en-US", {
        style: "currency",
        currency: "USD",
        maximumFractionDigits: 0
    }).format(value)
}

function ApartmentPanel({
    apartment,
    onFocus,
    rank
}: {
    apartment: Apartment
    onFocus: () => void
    rank: number
}) {
    return (
        <Card
            className="flex h-full flex-col overflow-hidden rounded-4xl border-border/70 bg-card shadow-sm"
            size="sm"
        >
            <CardHeader className="border-b">
                <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 space-y-1">
                        <CardDescription>
                            {rank === 0 ? "Selected" : `Alternative ${rank}`}
                        </CardDescription>
                        <CardTitle className="truncate text-lg">
                            {apartment.addressInput}
                        </CardTitle>
                    </div>
                    <Badge variant={rank === 0 ? "default" : "outline"}>
                        {apartment.workflowStatus.charAt(0).toUpperCase() +
                            apartment.workflowStatus.slice(1)}
                    </Badge>
                </div>
                <CardDescription>
                    {extractBorough(apartment.addressNormalized)}
                    {" · "}
                    {(() => {
                        const subway =
                            apartment.computed?.nearestSubwayMinutes ?? null
                        const commute =
                            apartment.computed?.commuteMinutes ?? null
                        if (subway != null && commute != null) {
                            return `${subway}m subway / ${commute}m commute`
                        }
                        if (subway != null) return `${subway}m subway`
                        if (commute != null) return `${commute}m commute`
                        return "—"
                    })()}
                </CardDescription>
            </CardHeader>

            <CardContent className="min-h-0 flex-1 p-0">
                <ScrollArea className="h-full">
                    <div className="grid gap-4 p-4">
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
                            <div className="flex items-center justify-between gap-3">
                                <span className="text-muted-foreground">
                                    Baths
                                </span>
                                <span className="font-medium">
                                    {apartment.bathrooms}
                                </span>
                            </div>
                            <Separator />
                            <div className="grid gap-1.5">
                                <span className="text-muted-foreground">
                                    Note
                                </span>
                                <p className="text-foreground/90 text-sm leading-6">
                                    {apartment.shortNote}
                                </p>
                            </div>
                        </div>

                        <div className="grid gap-2">
                            <span className="text-muted-foreground text-sm">
                                Features
                            </span>
                            <div className="flex flex-wrap gap-2">
                                {apartment.elevator === "yes" && (
                                    <Badge variant="outline">Elevator</Badge>
                                )}
                                {apartment.laundry !== "none" && (
                                    <Badge variant="outline">Laundry</Badge>
                                )}
                                {apartment.doorman === "yes" && (
                                    <Badge variant="outline">Doorman</Badge>
                                )}
                                {apartment.dishwasher === "yes" && (
                                    <Badge variant="outline">Dishwasher</Badge>
                                )}
                            </div>
                        </div>
                    </div>
                </ScrollArea>
            </CardContent>

            <CardFooter className="border-t px-4 py-3">
                <Button
                    variant="outline"
                    size="sm"
                    className="w-full"
                    onClick={onFocus}
                >
                    Focus this apartment
                </Button>
            </CardFooter>
        </Card>
    )
}

export function CompareSheet({
    open,
    onOpenChange,
    apartments,
    onSelectApartment
}: CompareSheetProps) {
    const compareSet = apartments.slice(0, 3)
    const compareGridClass =
        compareSet.length === 2 ? "lg:grid-cols-2" : "lg:grid-cols-3"

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent
                showCloseButton={false}
                className="flex h-[90vh] w-[min(94vw,96rem)] max-w-[min(94vw,96rem)] flex-col gap-0 overflow-hidden rounded-4xl p-0 sm:max-w-[min(94vw,96rem)]"
            >
                <div className="px-6 py-5">
                    <DialogHeader className="gap-2">
                        <DialogTitle>Compare apartments</DialogTitle>
                        <DialogDescription>
                            Side-by-side view of the selected listing and the
                            closest alternatives.
                        </DialogDescription>
                    </DialogHeader>

                    <div className="mt-4 flex flex-wrap items-center gap-2">
                        <Badge variant="secondary">
                            {compareSet.length} apartments
                        </Badge>
                        <Badge variant="outline">Map linked</Badge>
                    </div>
                </div>

                <div className="min-h-0 flex-1 p-4">
                    <div
                        className={[
                            "grid h-full min-h-0 gap-4",
                            compareGridClass
                        ].join(" ")}
                    >
                        {compareSet.map((apartment, index) => (
                            <ApartmentPanel
                                key={apartment.id}
                                apartment={apartment}
                                rank={index}
                                onFocus={() => {
                                    onSelectApartment(apartment.id)
                                    onOpenChange(false)
                                }}
                            />
                        ))}
                    </div>
                </div>

                <DialogFooter className="border-t px-6 py-4">
                    <div className="flex w-full items-center justify-between gap-3">
                        <span className="text-muted-foreground text-sm">
                            Compare selected rows without leaving the map view.
                        </span>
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
