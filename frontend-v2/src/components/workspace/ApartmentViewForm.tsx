import { XIcon } from "@phosphor-icons/react"
import { useMemo } from "react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { Separator } from "@/components/ui/separator"
import {
    SheetClose,
    SheetContent,
    SheetDescription,
    SheetFooter,
    SheetHeader,
    SheetTitle
} from "@/components/ui/sheet"
import { extractBorough, formatBedrooms, formatRent } from "@/lib/formatting"
import type { AddApartmentSheetProps } from "./apartment-form-utils"

export function ApartmentViewForm(
    props: Omit<AddApartmentSheetProps, "onSaveApartment"> & {
        onEditClick: () => void
    }
) {
    const { apartment, existingAddresses, onOpenChange, onEditClick } = props

    const duplicateAddress = useMemo(() => {
        if (!apartment) return false
        const normalized = apartment.addressInput.toLowerCase()
        return existingAddresses.some(entry => {
            if (entry.id === apartment.id) return false
            return entry.address.toLowerCase() === normalized
        })
    }, [existingAddresses, apartment])

    if (!apartment) return null

    const borough = extractBorough(apartment.addressNormalized)

    return (
        <SheetContent
            side="right"
            className="w-full sm:max-w-lg"
            showCloseButton={false}
        >
            <SheetHeader className="border-b px-6 py-5">
                <div className="flex items-start justify-between gap-3">
                    <div className="flex flex-col gap-1">
                        <SheetTitle>{apartment.addressInput}</SheetTitle>
                        <SheetDescription>
                            {borough
                                ? `Read-only details for ${borough}.`
                                : "Read-only details."}
                        </SheetDescription>
                    </div>
                    <div className="flex items-start gap-2">
                        <Button
                            variant="outline"
                            size="sm"
                            onClick={onEditClick}
                        >
                            Edit
                        </Button>
                        <SheetClose asChild>
                            <Button
                                variant="ghost"
                                size="icon-sm"
                                className="bg-secondary"
                            >
                                <XIcon />
                                <span className="sr-only">Close</span>
                            </Button>
                        </SheetClose>
                    </div>
                </div>
            </SheetHeader>

            <div className="min-h-0 flex-1 overflow-y-auto px-6 py-5">
                <div className="flex flex-col gap-5">
                    <div className="flex flex-col gap-2">
                        <Label htmlFor="view-address">Address</Label>
                        <span className="text-foreground text-sm">
                            {apartment.addressInput}
                        </span>
                    </div>

                    {borough && (
                        <div className="flex flex-col gap-2">
                            <Label>Borough</Label>
                            <span className="text-foreground text-sm">
                                {borough}
                            </span>
                        </div>
                    )}

                    <div className="grid gap-4 md:grid-cols-3">
                        <div className="flex flex-col gap-1">
                            <Label>Beds</Label>
                            <span className="text-foreground text-sm">
                                {formatBedrooms(apartment.bedrooms)}
                            </span>
                        </div>
                        <div className="flex flex-col gap-1">
                            <Label>Baths</Label>
                            <span className="text-foreground text-sm">
                                {apartment.bathrooms}
                            </span>
                        </div>
                        <div className="flex flex-col gap-1">
                            <Label>Sqft</Label>
                            <span className="text-foreground text-sm">
                                {apartment.squareFeet.toLocaleString()} ft²
                            </span>
                        </div>
                    </div>

                    <Separator />
                    <div className="grid gap-4 md:grid-cols-2">
                        <div className="flex flex-col gap-1">
                            <Label>Rent</Label>
                            <span className="font-semibold text-foreground text-sm">
                                {formatRent(apartment.rent)}
                            </span>
                        </div>
                        <div className="flex flex-col gap-1">
                            <Label>Status</Label>
                            <Badge
                                variant={
                                    duplicateAddress
                                        ? "destructive"
                                        : "secondary"
                                }
                            >
                                {apartment.workflowStatus}
                            </Badge>
                        </div>
                    </div>

                    <Separator />
                    <div className="grid grid-cols-2 gap-4">
                        <div className="flex flex-col gap-1">
                            <Label>Score</Label>
                            <span className="text-foreground text-sm">
                                {apartment.searchFitScore}
                            </span>
                        </div>
                        <div className="flex flex-col gap-1">
                            <Label>Final Score</Label>
                            <span className="text-foreground text-sm">
                                {apartment.finalDecisionScore ?? "—"}
                            </span>
                        </div>
                    </div>

                    {apartment.shortNote && (
                        <>
                            <Separator />
                            <div className="flex flex-col gap-2">
                                <Label>Note</Label>
                                <span className="text-muted-foreground text-sm leading-relaxed">
                                    {apartment.shortNote}
                                </span>
                            </div>
                        </>
                    )}

                    <Separator />
                    <div className="flex flex-col gap-2">
                        <Label>Features</Label>
                        <div className="flex flex-wrap gap-1.5">
                            {apartment.elevator === "yes" && (
                                <Badge
                                    variant="outline"
                                    className="px-2 py-0.5 text-[11px]"
                                >
                                    Elevator
                                </Badge>
                            )}
                            {apartment.laundry !== "none" && (
                                <Badge
                                    variant="outline"
                                    className="px-2 py-0.5 text-[11px]"
                                >
                                    Laundry
                                </Badge>
                            )}
                            {apartment.doorman === "yes" && (
                                <Badge
                                    variant="outline"
                                    className="px-2 py-0.5 text-[11px]"
                                >
                                    Doorman
                                </Badge>
                            )}
                            {apartment.dishwasher === "yes" && (
                                <Badge
                                    variant="outline"
                                    className="px-2 py-0.5 text-[11px]"
                                >
                                    Dishwasher
                                </Badge>
                            )}
                        </div>
                    </div>
                </div>
            </div>

            <SheetFooter className="border-t px-6 py-4 sm:justify-start">
                <Button
                    variant="outline"
                    size="sm"
                    onClick={() => onOpenChange(false)}
                >
                    Close
                </Button>
                <Button variant="default" size="sm" onClick={onEditClick}>
                    Edit apartment
                </Button>
            </SheetFooter>
        </SheetContent>
    )
}
