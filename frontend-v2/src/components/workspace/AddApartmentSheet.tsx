import { ArrowCounterClockwise, XIcon } from "@phosphor-icons/react"
import { useEffect, useMemo, useRef, useState } from "react"
import { toast } from "sonner"
import { pollForCompletion, refreshApartment } from "@/api/client"
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
    AlertDialogTrigger
} from "@/components/ui/alert-dialog"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
    Select,
    SelectContent,
    SelectGroup,
    SelectItem,
    SelectTrigger,
    SelectValue
} from "@/components/ui/select"
import { Separator } from "@/components/ui/separator"
import {
    Sheet,
    SheetClose,
    SheetContent,
    SheetDescription,
    SheetFooter,
    SheetHeader,
    SheetTitle
} from "@/components/ui/sheet"
import { Textarea } from "@/components/ui/textarea"
import { cn } from "@/lib/utils"

import type {
    Apartment,
    ApartmentInput,
    FeatureValue,
    WorkflowStatus
} from "@/types"

type ApartmentDraft = {
    addressInput: string
    listingUrl: string
    rent: string
    bedrooms: string
    bathrooms: string
    squareFeet: string
    workflowStatus: WorkflowStatus
    shortNote: string
    detailedNote: string
    elevator: FeatureValue
    laundry: string
    doorman: FeatureValue
    liveInSuper: FeatureValue
    dishwasher: FeatureValue
}

type AddApartmentSheetProps = {
    open: boolean
    mode: "create" | "edit" | "view"
    apartment: Apartment | null
    existingAddresses: Array<{ id: number; address: string }>
    onOpenChange: (open: boolean) => void
    onSaveApartment: (apartment: ApartmentInput) => void
    onRefreshComplete?: () => void
}

const blankDraft: ApartmentDraft = {
    addressInput: "",
    listingUrl: "",
    rent: "0",
    bedrooms: "0",
    bathrooms: "0",
    squareFeet: "0",
    workflowStatus: "new",
    shortNote: "",
    detailedNote: "",
    elevator: "unknown",
    laundry: "unknown",
    doorman: "unknown",
    liveInSuper: "unknown",
    dishwasher: "unknown"
}

function draftFromApartment(
    apartment: Apartment | null,
    mode: "create" | "edit" | "view"
): ApartmentDraft {
    if ((mode === "edit" || mode === "view") && apartment) {
        return {
            addressInput: apartment.addressInput,
            listingUrl: apartment.listingUrl,
            rent: String(apartment.rent),
            bedrooms: String(apartment.bedrooms),
            bathrooms: String(apartment.bathrooms),
            squareFeet: String(apartment.squareFeet),
            workflowStatus: apartment.workflowStatus,
            shortNote: apartment.shortNote,
            detailedNote: apartment.detailedNote,
            elevator: apartment.elevator,
            laundry: apartment.laundry,
            doorman: apartment.doorman,
            liveInSuper: apartment.liveInSuper,
            dishwasher: apartment.dishwasher
        }
    }

    return blankDraft
}

const rentFormatter = new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0
})
function formatRent(value: number) {
    return rentFormatter.format(value)
}

function formatBedrooms(bedrooms: number): string {
    if (bedrooms === 0) return "Studio"
    if (bedrooms === 1) return "1BR"
    return `${bedrooms}BR`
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

// ─── View Mode Component ────────────────────────────────────────────────

function ApartmentViewForm(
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
    }, [apartment?.id, existingAddresses, apartment?.addressInput, apartment])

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

// ─── Edit/Create Mode Component ─────────────────────────────────────────

function ApartmentEditorForm(props: AddApartmentSheetProps) {
    const {
        mode,
        apartment,
        existingAddresses,
        onOpenChange,
        onSaveApartment,
        onRefreshComplete
    } = props
    const [draft, setDraft] = useState<ApartmentDraft>(() =>
        draftFromApartment(apartment, mode)
    )

    const abortRef = useRef<AbortController | null>(null)

    useEffect(() => {
        return () => {
            abortRef.current?.abort()
        }
    }, [])

    const duplicateAddress = useMemo(() => {
        const normalizedAddress = draft.addressInput.trim().toLowerCase()
        if (!normalizedAddress) return false
        return existingAddresses.some(entry => {
            if (mode === "edit" && apartment?.id === entry.id) return false
            return entry.address.trim().toLowerCase() === normalizedAddress
        })
    }, [apartment?.id, draft.addressInput, existingAddresses, mode])

    const [refreshing, setRefreshing] = useState(false)
    const canSubmit = draft.addressInput.trim().length > 0 && !duplicateAddress

    async function handleRefresh(force = false) {
        if (!apartment?.id) return

        // Cancel any in-flight polling
        abortRef.current?.abort()
        const controller = new AbortController()
        abortRef.current = controller

        setRefreshing(true)
        toast.loading("Refreshing…")

        try {
            const result = await refreshApartment(
                apartment.id,
                ["vendor", "geocode", "commute", "subway", "poi"],
                controller.signal,
                force
            )

            if (result.conflict) {
                toast.dismiss()
                toast.error("Already refreshing — please wait")
                setRefreshing(false)
                return
            }

            // Optimistically show loading state
            const pollResult = await pollForCompletion(
                apartment.id,
                60000,
                controller.signal
            )

            toast.dismiss()

            if (pollResult.status === "completed") {
                toast.success("Apartment refreshed")
                onRefreshComplete?.()
            } else if (pollResult.status === "failed") {
                toast.error("Refresh failed")
            } else if (pollResult.status === "timeout") {
                toast.warning(
                    "Refresh taking longer than expected — data will update when ready"
                )
            }
            // "aborted" means component unmounted — silent
        } catch (error) {
            toast.dismiss()
            if (error instanceof DOMException && error.name === "AbortError") {
                // Silent — component unmounted
            } else {
                toast.error("Refresh failed")
            }
        } finally {
            setRefreshing(false)
            if (abortRef.current === controller) {
                abortRef.current = null
            }
        }
    }

    return (
        <SheetContent
            side="right"
            className="w-full sm:max-w-lg"
            showCloseButton={false}
        >
            <SheetHeader className="border-b px-6 py-5">
                <div className="flex items-start justify-between gap-3">
                    <div className="flex flex-col gap-1">
                        <SheetTitle>
                            {mode === "edit"
                                ? "Edit apartment"
                                : "Add apartment"}
                        </SheetTitle>
                        <SheetDescription>
                            {mode === "edit"
                                ? "Update the selected listing."
                                : "Add a listing into the workspace."}
                        </SheetDescription>
                    </div>
                    <div className="flex items-start gap-2">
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
                        <Label htmlFor="addressInput">Address</Label>
                        <Input
                            id="addressInput"
                            name="addressInput"
                            autoComplete="street-address"
                            autoFocus
                            aria-invalid={duplicateAddress}
                            value={draft.addressInput}
                            onChange={event => {
                                setDraft(current => ({
                                    ...current,
                                    addressInput: event.target.value
                                }))
                            }}
                            placeholder="92 E 7th St"
                        />
                        {duplicateAddress ? (
                            <p className="text-destructive text-sm">
                                That address already exists.
                            </p>
                        ) : null}
                    </div>

                    <div className="flex flex-col gap-2">
                        <Label htmlFor="listingUrl">Listing URL</Label>
                        <Input
                            id="listingUrl"
                            value={draft.listingUrl}
                            onChange={event => {
                                setDraft(current => ({
                                    ...current,
                                    listingUrl: event.target.value
                                }))
                            }}
                            placeholder="https://streeteasy.com/..."
                        />
                    </div>

                    <div className="grid grid-cols-3 gap-3">
                        <div className="flex flex-col gap-1">
                            <Label htmlFor="bedrooms">Beds</Label>
                            <Select
                                value={draft.bedrooms}
                                onValueChange={value =>
                                    setDraft(current => ({
                                        ...current,
                                        bedrooms: value
                                    }))
                                }
                            >
                                <SelectTrigger className="h-8" id="bedrooms">
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectGroup>
                                        <SelectItem value="0">
                                            Studio
                                        </SelectItem>
                                        <SelectItem value="1">1BR</SelectItem>
                                        <SelectItem value="2">2BR</SelectItem>
                                        <SelectItem value="3">3BR+</SelectItem>
                                    </SelectGroup>
                                </SelectContent>
                            </Select>
                        </div>

                        <div className="flex flex-col gap-1">
                            <Label htmlFor="bathrooms">Baths</Label>
                            <Input
                                id="bathrooms"
                                type="number"
                                step="0.5"
                                value={draft.bathrooms}
                                onChange={event =>
                                    setDraft(current => ({
                                        ...current,
                                        bathrooms: event.target.value
                                    }))
                                }
                                placeholder="1"
                            />
                        </div>
                        <div className="flex flex-col gap-1">
                            <Label htmlFor="squareFeet">Sqft</Label>
                            <Input
                                id="squareFeet"
                                type="number"
                                value={draft.squareFeet}
                                onChange={event =>
                                    setDraft(current => ({
                                        ...current,
                                        squareFeet: event.target.value
                                    }))
                                }
                                placeholder="650"
                            />
                        </div>
                    </div>

                    <Separator />
                    <div className="flex flex-col gap-1">
                        <Label htmlFor="rent">Rent ($/mo)</Label>
                        <Input
                            id="rent"
                            type="number"
                            value={draft.rent}
                            onChange={event =>
                                setDraft(current => ({
                                    ...current,
                                    rent: event.target.value
                                }))
                            }
                            placeholder="4000"
                        />
                    </div>

                    <Separator />
                    <div className="flex flex-col gap-1">
                        <Label htmlFor="workflowStatus">Status</Label>
                        <Select
                            value={draft.workflowStatus}
                            onValueChange={value =>
                                setDraft(current => ({
                                    ...current,
                                    workflowStatus: value as WorkflowStatus
                                }))
                            }
                        >
                            <SelectTrigger id="workflowStatus">
                                <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="new">New</SelectItem>
                                <SelectItem value="maybe">Maybe</SelectItem>
                                <SelectItem value="toured">Toured</SelectItem>
                                <SelectItem value="shortlist">
                                    Shortlist
                                </SelectItem>
                                <SelectItem value="rejected">
                                    Rejected
                                </SelectItem>
                                <SelectItem value="deleted">Deleted</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>

                    <Separator />
                    <div className="flex flex-col gap-2">
                        <Label htmlFor="shortNote">Short Note</Label>
                        <Textarea
                            id="shortNote"
                            value={draft.shortNote}
                            onChange={event =>
                                setDraft(current => ({
                                    ...current,
                                    shortNote: event.target.value
                                }))
                            }
                            placeholder="Brief description..."
                            rows={2}
                        />
                    </div>

                    <div className="flex flex-col gap-2">
                        <Label htmlFor="detailedNote">Detailed Note</Label>
                        <Textarea
                            id="detailedNote"
                            value={draft.detailedNote}
                            onChange={event =>
                                setDraft(current => ({
                                    ...current,
                                    detailedNote: event.target.value
                                }))
                            }
                            placeholder="Detailed notes..."
                            rows={3}
                        />
                    </div>

                    <Separator />
                    <div className="flex flex-col gap-2">
                        <Label>Features</Label>
                        <div className="grid grid-cols-2 gap-3">
                            {(
                                [
                                    ["elevator", "Elevator"],
                                    ["doorman", "Doorman"],
                                    ["liveInSuper", "Live-in Super"],
                                    ["dishwasher", "Dishwasher"]
                                ] as const
                            ).map(([key, label]) => (
                                <div key={key} className="flex flex-col gap-1">
                                    <Label className="text-xs">{label}</Label>
                                    <Select
                                        value={draft[key]}
                                        onValueChange={value =>
                                            setDraft(current => ({
                                                ...current,
                                                [key]: value as FeatureValue
                                            }))
                                        }
                                    >
                                        <SelectTrigger className="h-8">
                                            <SelectValue />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="yes">
                                                Yes
                                            </SelectItem>
                                            <SelectItem value="no">
                                                No
                                            </SelectItem>
                                            <SelectItem value="unknown">
                                                Unknown
                                            </SelectItem>
                                        </SelectContent>
                                    </Select>
                                </div>
                            ))}
                            <div className="flex flex-col gap-1">
                                <Label className="text-xs">Laundry</Label>
                                <Select
                                    value={draft.laundry}
                                    onValueChange={value =>
                                        setDraft(current => ({
                                            ...current,
                                            laundry: value
                                        }))
                                    }
                                >
                                    <SelectTrigger className="h-8">
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="in_unit">
                                            In Unit
                                        </SelectItem>
                                        <SelectItem value="in_building">
                                            In Building
                                        </SelectItem>
                                        <SelectItem value="none">
                                            None
                                        </SelectItem>
                                        <SelectItem value="unknown">
                                            Unknown
                                        </SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>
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
                    Cancel
                </Button>
                {mode === "edit" && apartment?.id && (
                    <>
                        <Button
                            variant="outline"
                            size="sm"
                            disabled={refreshing}
                            className="gap-1"
                            onClick={() => handleRefresh()}
                        >
                            <ArrowCounterClockwise
                                className={cn(
                                    "size-4",
                                    refreshing && "animate-spin"
                                )}
                            />
                            Refresh
                        </Button>
                        <AlertDialog>
                            <AlertDialogTrigger asChild>
                                <Button
                                    variant="outline"
                                    size="sm"
                                    disabled={refreshing}
                                    className="gap-1"
                                >
                                    <ArrowCounterClockwise
                                        className={cn(
                                            "size-4",
                                            refreshing && "animate-spin"
                                        )}
                                    />
                                    Force Refresh
                                </Button>
                            </AlertDialogTrigger>
                            <AlertDialogContent>
                                <AlertDialogHeader>
                                    <AlertDialogTitle>
                                        Force refresh?
                                    </AlertDialogTitle>
                                    <AlertDialogDescription>
                                        This will re-fetch all location data
                                        (geocoding, commute, subway, POIs) in
                                        the background. This may take up to 90
                                        seconds.
                                    </AlertDialogDescription>
                                </AlertDialogHeader>
                                <AlertDialogFooter>
                                    <AlertDialogCancel>
                                        Cancel
                                    </AlertDialogCancel>
                                    <AlertDialogAction
                                        onClick={() => handleRefresh(true)}
                                    >
                                        Refresh
                                    </AlertDialogAction>
                                </AlertDialogFooter>
                            </AlertDialogContent>
                        </AlertDialog>
                    </>
                )}
                <Button
                    type="button"
                    disabled={!canSubmit}
                    onClick={() => {
                        if (duplicateAddress) return

                        const nextApartment: ApartmentInput = {
                            ...(mode === "edit" && apartment?.id
                                ? { id: apartment.id }
                                : {}),
                            addressInput: draft.addressInput.trim(),
                            listingUrl: draft.listingUrl.trim(),
                            rent: Number(draft.rent) || undefined,
                            bedrooms: Number(draft.bedrooms) || undefined,
                            bathrooms: Number(draft.bathrooms) || undefined,
                            squareFeet: Number(draft.squareFeet) || undefined,
                            workflowStatus: draft.workflowStatus,
                            shortNote: draft.shortNote.trim() || undefined,
                            detailedNote:
                                draft.detailedNote.trim() || undefined,
                            elevator: draft.elevator,
                            laundry: draft.laundry as
                                | "in_unit"
                                | "in_building"
                                | "none"
                                | "unknown",
                            doorman: draft.doorman,
                            liveInSuper: draft.liveInSuper,
                            dishwasher: draft.dishwasher
                        }

                        onSaveApartment(nextApartment)
                        onOpenChange(false)
                    }}
                >
                    {mode === "edit" ? "Save changes" : "Add apartment"}
                </Button>
            </SheetFooter>
        </SheetContent>
    )
}

export function AddApartmentSheet(props: AddApartmentSheetProps) {
    const { open, mode, apartment } = props

    const [internalMode, setInternalMode] = useState<"view" | "edit">(
        mode as "view" | "edit"
    )

    if (!open || (!apartment && mode === "view")) return null

    function handleEditClick() {
        if (internalMode === "view") {
            setInternalMode("edit")
        }
    }

    const editorMode =
        mode === "view" && internalMode === "edit" ? "edit" : mode

    return (
        <Sheet open={open} onOpenChange={props.onOpenChange}>
            <div
                key={`content-${internalMode}`}
                className="fade-in animate-in duration-200"
            >
                {open ? (
                    internalMode === "view" ? (
                        <ApartmentViewForm
                            key={`view-${apartment?.id ?? "new"}`}
                            {...props}
                            apartment={apartment}
                            onEditClick={handleEditClick}
                        />
                    ) : (
                        <ApartmentEditorForm
                            key={`${editorMode}-${apartment?.id ?? "new"}`}
                            {...props}
                            mode={editorMode}
                        />
                    )
                ) : null}
            </div>
        </Sheet>
    )
}
