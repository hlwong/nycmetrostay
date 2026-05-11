import {
    ArrowSquareOutIcon,
    CompassIcon,
    MapPinIcon,
    TrashIcon
} from "@phosphor-icons/react"
import { useState } from "react"
import { toast } from "sonner"
import { softDeleteApartment } from "@/api/client"
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle
} from "@/components/ui/alert-dialog"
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
import { getStatusBadgeVariant } from "@/lib/status-utils"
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
    onDeleted: (id: number) => void
    commuteDestination?: string
}

const rentFormatter = new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0
})
function formatRent(value: number) {
    return rentFormatter.format(value)
}

export function ApartmentDetailsDialog({
    open,
    apartment,
    onOpenChange,
    onDeleted,
    commuteDestination
}: ApartmentDetailsDialogProps) {
    const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false)
    const [isDeleting, setIsDeleting] = useState(false)

    async function handleDelete() {
        if (!apartment) return
        setIsDeleting(true)
        try {
            await softDeleteApartment(apartment.id)
            setDeleteConfirmOpen(false)
            onOpenChange(false)
            toast.success("Apartment deleted")
            onDeleted(apartment.id)
        } catch {
            toast.error("Failed to delete apartment. Please try again.")
        } finally {
            setIsDeleting(false)
        }
    }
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
                                            <Badge
                                                variant={getStatusBadgeVariant(
                                                    apartment.workflowStatus
                                                )}
                                            >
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
                                                    {apartment.finalDecisionScore ??
                                                        apartment.searchFitScore}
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

                                        {apartment.positiveTags?.length ? (
                                            <div className="grid gap-1.5">
                                                <span className="text-muted-foreground text-sm">
                                                    Positive tags
                                                </span>
                                                <div className="flex flex-wrap gap-1.5">
                                                    {apartment.positiveTags.map(
                                                        tag => (
                                                            <Badge
                                                                key={tag}
                                                                variant={
                                                                    "default"
                                                                }
                                                                className="bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-300"
                                                            >
                                                                {typeof tag ===
                                                                "string"
                                                                    ? tag
                                                                    : String(
                                                                          tag
                                                                      )}
                                                            </Badge>
                                                        )
                                                    )}
                                                </div>
                                            </div>
                                        ) : null}

                                        {apartment.warningTags?.length ? (
                                            <div className="grid gap-1.5">
                                                <span className="text-muted-foreground text-sm">
                                                    Warnings
                                                </span>
                                                <div className="flex flex-wrap gap-1.5">
                                                    {apartment.warningTags.map(
                                                        tag => (
                                                            <Badge
                                                                key={tag}
                                                                variant={
                                                                    "outline"
                                                                }
                                                                className="bg-amber-50 text-amber-800 dark:bg-amber-900/20 dark:text-amber-300"
                                                            >
                                                                {typeof tag ===
                                                                "string"
                                                                    ? tag
                                                                    : String(
                                                                          tag
                                                                      )}
                                                            </Badge>
                                                        )
                                                    )}
                                                </div>
                                            </div>
                                        ) : null}

                                        {apartment.layoutSpaceRating !=
                                            null && (
                                            <div className="grid gap-1.5">
                                                <span className="text-muted-foreground text-sm">
                                                    Tour review
                                                </span>
                                                <div className="grid grid-cols-2 gap-2 text-sm">
                                                    {apartment.layoutSpaceRating !=
                                                        null && (
                                                        <div className="flex items-center justify-between gap-2 rounded-md bg-muted/50 px-3 py-1.5">
                                                            <span className="text-muted-foreground text-xs">
                                                                Layout
                                                            </span>
                                                            <span className="font-medium">
                                                                {
                                                                    apartment.layoutSpaceRating
                                                                }
                                                                /5
                                                            </span>
                                                        </div>
                                                    )}
                                                    {apartment.buildingCommonRating !=
                                                        null && (
                                                        <div className="flex items-center justify-between gap-2 rounded-md bg-muted/50 px-3 py-1.5">
                                                            <span className="text-muted-foreground text-xs">
                                                                Common
                                                            </span>
                                                            <span className="font-medium">
                                                                {
                                                                    apartment.buildingCommonRating
                                                                }
                                                                /5
                                                            </span>
                                                        </div>
                                                    )}
                                                    {apartment.streetNoiseRating !=
                                                        null && (
                                                        <div className="flex items-center justify-between gap-2 rounded-md bg-muted/50 px-3 py-1.5">
                                                            <span className="text-muted-foreground text-xs">
                                                                Noise
                                                            </span>
                                                            <span className="font-medium">
                                                                {
                                                                    apartment.streetNoiseRating
                                                                }
                                                                /5
                                                            </span>
                                                        </div>
                                                    )}
                                                    {apartment.valueAfterSeeingRating !=
                                                        null && (
                                                        <div className="flex items-center justify-between gap-2 rounded-md bg-muted/50 px-3 py-1.5">
                                                            <span className="text-muted-foreground text-xs">
                                                                Value
                                                            </span>
                                                            <span className="font-medium">
                                                                {
                                                                    apartment.valueAfterSeeingRating
                                                                }
                                                                /5
                                                            </span>
                                                        </div>
                                                    )}
                                                </div>
                                            </div>
                                        )}

                                        {apartment.sourceName && (
                                            <div className="grid gap-1.5">
                                                <span className="text-muted-foreground text-sm">
                                                    Source
                                                </span>
                                                <div className="flex items-center gap-2 text-sm">
                                                    <span>
                                                        {apartment.sourceName}
                                                    </span>
                                                    {apartment.sourceListingId && (
                                                        <span className="text-muted-foreground text-xs">
                                                            (#
                                                            {
                                                                apartment.sourceListingId
                                                            }
                                                            )
                                                        </span>
                                                    )}
                                                </div>
                                            </div>
                                        )}

                                        {apartment.computed
                                            ?.displayContextStale && (
                                            <div className="grid gap-1.5">
                                                <Badge
                                                    variant="outline"
                                                    className="w-fit border-amber-400 bg-amber-50 text-amber-800 dark:bg-amber-900/20 dark:text-amber-300"
                                                >
                                                    Data may be stale
                                                </Badge>
                                            </div>
                                        )}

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
                                                ].reduce<React.ReactNode[]>(
                                                    (acc, amenity) => {
                                                        if (!amenity) return acc
                                                        acc.push(
                                                            <Badge
                                                                key={amenity}
                                                                variant="outline"
                                                            >
                                                                {amenity}
                                                            </Badge>
                                                        )
                                                        return acc
                                                    },
                                                    []
                                                )}
                                            </div>
                                        </div>
                                    </CardContent>
                                    <CardFooter className="border-t px-4 py-3">
                                        <div className="flex w-full flex-col gap-2 sm:flex-row sm:justify-end">
                                            {apartment.listingUrl && (
                                                <Button
                                                    variant="outline"
                                                    size="sm"
                                                    onClick={() => {
                                                        window.open(
                                                            apartment.listingUrl,
                                                            "_blank",
                                                            "noopener,noreferrer"
                                                        )
                                                    }}
                                                >
                                                    <ArrowSquareOutIcon className="mr-1.5 size-3.5" />
                                                    View listing
                                                </Button>
                                            )}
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
                                                <MapPinIcon className="mr-1.5 size-3.5" />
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
                                                <CompassIcon className="mr-1.5 size-3.5" />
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
                    <div className="flex w-full items-center justify-between gap-3">
                        <Button
                            variant="destructive"
                            size="sm"
                            onClick={() => setDeleteConfirmOpen(true)}
                        >
                            <TrashIcon className="mr-1.5 size-3.5" />
                            Delete apartment
                        </Button>
                        <div className="flex items-center gap-3">
                            <Button
                                variant="outline"
                                size="sm"
                                onClick={() => onOpenChange(false)}
                            >
                                Close{" "}
                                <kbd className="ml-1 rounded-md border bg-muted px-1 font-mono text-[10px] text-muted-foreground">
                                    Esc
                                </kbd>
                            </Button>
                        </div>
                    </div>
                </DialogFooter>

                <AlertDialog
                    open={deleteConfirmOpen}
                    onOpenChange={setDeleteConfirmOpen}
                >
                    <AlertDialogContent>
                        <AlertDialogHeader>
                            <AlertDialogTitle>
                                Delete apartment
                            </AlertDialogTitle>
                            <AlertDialogDescription>
                                Are you sure you want to delete this apartment?
                                This will remove it from the data table and
                                cannot be undone.
                            </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                            <AlertDialogCancel disabled={isDeleting}>
                                Cancel
                            </AlertDialogCancel>
                            <AlertDialogAction
                                disabled={isDeleting}
                                onClick={handleDelete}
                            >
                                {isDeleting ? "Deleting…" : "Delete"}
                            </AlertDialogAction>
                        </AlertDialogFooter>
                    </AlertDialogContent>
                </AlertDialog>
            </DialogContent>
        </Dialog>
    )
}
