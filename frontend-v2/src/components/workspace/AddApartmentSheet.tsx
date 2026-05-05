import { XIcon } from "@phosphor-icons/react"
import { useMemo, useState } from "react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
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

import type { Apartment } from "@/types"

type ApartmentDraft = {
    address: string
    neighborhood: string
    rent: string
    beds: string
    baths: string
    sqft: string
    transit: string
    score: string
    status: string
    note: string
    amenities: string
    selected: boolean
}

type AddApartmentSheetProps = {
    open: boolean
    mode: "create" | "edit" | "view"
    apartment: Apartment | null
    existingAddresses: Array<{ id: string; address: string }>
    onOpenChange: (open: boolean) => void
    onSaveApartment: (apartment: {
        id?: string
        address: string
        neighborhood: string
        rent: number
        beds: string
        baths: string
        sqft: number
        score: number
        status: string
        transit: string
        note: string
        amenities: string[]
        selected: boolean
    }) => void
}

function splitAmenities(raw: string) {
    return raw
        .split(",")
        .map(item => item.trim())
        .filter(Boolean)
}

const blankDraft: ApartmentDraft = {
    address: "",
    neighborhood: "",
    rent: "0",
    beds: "Studio",
    baths: "",
    sqft: "0",
    transit: "",
    score: "0",
    status: "Unspecified",
    note: "",
    amenities: "",
    selected: true
}

function draftFromApartment(
    apartment: Apartment | null,
    mode: "create" | "edit" | "view"
) {
    if ((mode === "edit" || mode === "view") && apartment) {
        return {
            address: apartment.address,
            neighborhood: apartment.neighborhood,
            rent: String(apartment.rent),
            beds: apartment.beds,
            baths: apartment.baths,
            sqft: String(apartment.sqft),
            transit: apartment.transit,
            score: String(apartment.score),
            status: apartment.status,
            note: apartment.note,
            amenities: apartment.amenities.join(", "),
            selected: true
        }
    }

    return blankDraft
}

function formatRent(value: number) {
    return new Intl.NumberFormat("en-US", {
        style: "currency",
        currency: "USD",
        maximumFractionDigits: 0
    }).format(value)
}

// ─── View Mode Component ────────────────────────────────────────────────

function ApartmentViewForm(
    props: Omit<AddApartmentSheetProps, "onSaveApartment"> & {
        onEditClick: () => void
    }
) {
    const { apartment, existingAddresses, onOpenChange, onEditClick } = props
    if (!apartment) return null

    const duplicateAddress = useMemo(() => {
        const normalizedAddress = apartment.address.toLowerCase()
        return existingAddresses.some(entry => {
            if (entry.id === apartment.id) return false
            return entry.address.toLowerCase() === normalizedAddress
        })
    }, [apartment.id, existingAddresses])

    return (
        <SheetContent
            side="right"
            className="w-full sm:max-w-lg"
            showCloseButton={false}
        >
            <SheetHeader className="border-b px-6 py-5">
                <div className="flex items-start justify-between gap-3">
                    <div className="flex flex-col gap-1">
                        <div className="flex items-center gap-2">
                            <SheetTitle>{apartment.address}</SheetTitle>
                            <Badge variant="secondary">
                                {formatRent(apartment.rent)}
                            </Badge>
                        </div>
                        <SheetDescription>
                            Read-only details for {apartment.neighborhood}.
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
                    {/* Address */}
                    <div className="flex flex-col gap-2">
                        <Label htmlFor="view-address">Address</Label>
                        <span className="text-sm text-foreground">
                            {apartment.address}
                        </span>
                    </div>

                    {/* Neighborhood + Beds/Baths grid */}
                    <div className="grid gap-4 md:grid-cols-2">
                        <div className="flex flex-col gap-2">
                            <Label>Neighborhood</Label>
                            <span className="text-sm text-foreground">
                                {apartment.neighborhood}
                            </span>
                        </div>
                        <div className="grid grid-cols-3 gap-2">
                            <div className="flex flex-col gap-1">
                                <Label>Beds</Label>
                                <span className="text-sm text-foreground">
                                    {apartment.beds}
                                </span>
                            </div>
                            <div className="flex flex-col gap-1">
                                <Label>Baths</Label>
                                <span className="text-sm text-foreground">
                                    {apartment.baths}
                                </span>
                            </div>
                            <div className="flex flex-col gap-1">
                                <Label>Sqft</Label>
                                <span className="text-sm text-foreground">
                                    {apartment.sqft.toLocaleString()} ft²
                                </span>
                            </div>
                        </div>
                    </div>

                    {/* Rent + Transit */}
                    <Separator />
                    <div className="grid gap-4 md:grid-cols-2">
                        <div className="flex flex-col gap-1">
                            <Label>Rent</Label>
                            <span className="text-sm font-semibold text-foreground">
                                {formatRent(apartment.rent)}
                            </span>
                        </div>
                        <div className="flex flex-col gap-1">
                            <Label>Transit</Label>
                            <span className="text-sm text-foreground">
                                {apartment.transit}
                            </span>
                        </div>
                    </div>

                    {/* Score + Status */}
                    <Separator />
                    <div className="grid gap-4 md:grid-cols-2">
                        <div className="flex flex-col gap-1">
                            <Label>Score</Label>
                            <span className="text-sm text-foreground">
                                {apartment.score}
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
                                {apartment.status}
                            </Badge>
                        </div>
                    </div>

                    {/* Note */}
                    <Separator />
                    <div className="flex flex-col gap-2">
                        <Label>Note</Label>
                        <span className="text-sm text-muted-foreground leading-relaxed">
                            {apartment.note}
                        </span>
                    </div>

                    {/* Amenities */}
                    <Separator />
                    <div className="flex flex-col gap-2">
                        <Label>Amenities</Label>
                        <div className="flex flex-wrap gap-1.5">
                            {apartment.amenities.map(amenity => (
                                <Badge
                                    key={amenity}
                                    variant="outline"
                                    className="px-2 py-0.5 text-[11px]"
                                >
                                    {amenity}
                                </Badge>
                            ))}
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

// ─── Edit/Create Mode Component (unchanged) ─────────────────────────────

function ApartmentEditorForm(props: AddApartmentSheetProps) {
    const {
        mode,
        apartment,
        existingAddresses,
        onOpenChange,
        onSaveApartment
    } = props
    const [draft, setDraft] = useState<ApartmentDraft>(() =>
        draftFromApartment(apartment, mode)
    )

    const duplicateAddress = useMemo(() => {
        const normalizedAddress = draft.address.trim().toLowerCase()
        if (!normalizedAddress) {
            return false
        }

        return existingAddresses.some(entry => {
            if (mode === "edit" && apartment?.id === entry.id) {
                return false
            }

            return entry.address.trim().toLowerCase() === normalizedAddress
        })
    }, [apartment?.id, draft.address, existingAddresses, mode])

    const canSubmit = draft.address.trim().length > 0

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
                                ? "Update the selected listing and keep the workspace in sync."
                                : "Add a listing into the workspace and keep the browsing context intact."}
                        </SheetDescription>
                    </div>
                    <div className="flex items-start gap-2">
                        <Badge variant="secondary">
                            {mode === "edit" ? "Edit" : "Create"}
                        </Badge>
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
                        <Label htmlFor="address">Address</Label>
                        <Input
                            id="address"
                            name="address"
                            autoComplete="street-address"
                            autoFocus
                            aria-invalid={duplicateAddress}
                            value={draft.address}
                            onChange={event => {
                                setDraft(current => ({
                                    ...current,
                                    address: event.target.value
                                }))
                            }}
                            placeholder="92 E 7th St"
                        />
                        {duplicateAddress ? (
                            <p className="text-sm text-destructive">
                                That address already exists in the list.
                            </p>
                        ) : null}
                    </div>

                    <div className="flex flex-col gap-2">
                        <Label htmlFor="neighborhood">Neighborhood</Label>
                        <Input
                            id="neighborhood"
                            value={draft.neighborhood}
                            onChange={event => {
                                setDraft(current => ({
                                    ...current,
                                    neighborhood: event.target.value
                                }))
                            }}
                            placeholder="Upper West Side"
                        />
                    </div>
                    <div className="grid grid-cols-3 gap-3">
                        <div className="flex flex-col gap-1">
                            <Label htmlFor="beds">Beds</Label>
                            <Select
                                value={draft.beds}
                                onValueChange={value =>
                                    setDraft(current => ({
                                        ...current,
                                        beds: value
                                    }))
                                }
                            >
                                <SelectTrigger className="h-8" id="beds">
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectGroup>
                                        <SelectItem value="Studio">
                                            Studio
                                        </SelectItem>
                                        <SelectItem value="1 bed">
                                            1 bed
                                        </SelectItem>
                                        <SelectItem value="2 beds">
                                            2 beds
                                        </SelectItem>
                                        <SelectItem value="3+ beds">
                                            3+ beds
                                        </SelectItem>
                                    </SelectGroup>
                                </SelectContent>
                            </Select>
                        </div>

                        <div className="flex flex-col gap-1">
                            <Label htmlFor="baths">Baths</Label>
                            <Input
                                id="baths"
                                value={draft.baths}
                                onChange={event =>
                                    setDraft(current => ({
                                        ...current,
                                        baths: event.target.value
                                    }))
                                }
                                placeholder="Full"
                            />
                        </div>
                        <div className="flex flex-col gap-1">
                            <Label htmlFor="sqft">Sqft</Label>
                            <Input
                                id="sqft"
                                type="number"
                                value={draft.sqft}
                                onChange={event =>
                                    setDraft(current => ({
                                        ...current,
                                        sqft: event.target.value
                                    }))
                                }
                                placeholder="650"
                            />
                        </div>
                    </div>

                    <Separator />
                    <div className="grid gap-4 md:grid-cols-2">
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
                        <div className="flex flex-col gap-1">
                            <Label htmlFor="transit">Transit</Label>
                            <Input
                                id="transit"
                                value={draft.transit}
                                onChange={event =>
                                    setDraft(current => ({
                                        ...current,
                                        transit: event.target.value
                                    }))
                                }
                                placeholder="4 min to 72 St"
                            />
                        </div>
                    </div>

                    <Separator />
                    <div className="grid gap-4 md:grid-cols-2">
                        <div className="flex flex-col gap-1">
                            <Label htmlFor="score">Score</Label>
                            <Input
                                id="score"
                                type="number"
                                value={draft.score}
                                onChange={event =>
                                    setDraft(current => ({
                                        ...current,
                                        score: event.target.value
                                    }))
                                }
                                placeholder="85"
                            />
                        </div>
                        <div className="flex flex-col gap-1">
                            <Label htmlFor="status">Status</Label>
                            <Select
                                value={draft.status}
                                onValueChange={value =>
                                    setDraft(current => ({
                                        ...current,
                                        status: value
                                    }))
                                }
                            >
                                <SelectTrigger id="status" className="">
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="Top match">
                                        Top match
                                    </SelectItem>
                                    <SelectItem value="Good value">
                                        Good value
                                    </SelectItem>
                                    <SelectItem value="Fast move">
                                        Fast move
                                    </SelectItem>
                                    <SelectItem value="Shared option">
                                        Shared option
                                    </SelectItem>
                                    <SelectItem value="Walkable">
                                        Walkable
                                    </SelectItem>
                                    <SelectItem value="Unspecified">
                                        Unspecified
                                    </SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                    </div>

                    <Separator />
                    <div className="flex flex-col gap-2">
                        <Label htmlFor="note">Note</Label>
                        <Textarea
                            id="note"
                            value={draft.note}
                            onChange={event =>
                                setDraft(current => ({
                                    ...current,
                                    note: event.target.value
                                }))
                            }
                            placeholder="Brief description of the apartment..."
                            rows={3}
                        />
                    </div>

                    <Separator />
                    <div className="flex flex-col gap-2">
                        <Label htmlFor="amenities">
                            Amenities (comma-separated)
                        </Label>
                        <Input
                            id="amenities"
                            value={draft.amenities}
                            onChange={event =>
                                setDraft(current => ({
                                    ...current,
                                    amenities: event.target.value
                                }))
                            }
                            placeholder="Doorman, Laundry, Pets, Elevator"
                        />
                    </div>

                    <Separator />
                    <div className="flex items-center gap-2">
                        <Checkbox
                            id="selected"
                            checked={draft.selected}
                            onCheckedChange={checked =>
                                setDraft(current => ({
                                    ...current,
                                    selected: !!checked
                                }))
                            }
                        />
                        <Label htmlFor="selected" className="text-sm">
                            Select this apartment for comparison
                        </Label>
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
                <Button
                    type="button"
                    disabled={!canSubmit}
                    onClick={() => {
                        if (duplicateAddress) return

                        const nextApartment = {
                            id: mode === "edit" ? apartment?.id : undefined,
                            address: draft.address.trim(),
                            neighborhood:
                                draft.neighborhood.trim() || "Unassigned",
                            rent: Number(draft.rent) || 0,
                            beds: draft.beds.trim() || "Unknown",
                            baths: draft.baths.trim() || "Unknown",
                            sqft: Number(draft.sqft) || 0,
                            score: Number(draft.score) || 0,
                            status: draft.status.trim() || "Unspecified",
                            transit: draft.transit.trim() || "Not set",
                            note: draft.note.trim(),
                            amenities: splitAmenities(draft.amenities),
                            selected: draft.selected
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

    if (!open || (!apartment && mode === "view")) return null

    // View mode handler — transitions to edit mode inline
    const [internalMode, setInternalMode] = useState<"view" | "edit">(
        mode as "view" | "edit"
    )

    function handleEditClick() {
        if (internalMode === "view") {
            setInternalMode("edit")
        }
    }

    const editorMode =
        mode === "view" && internalMode === "edit" ? "edit" : mode

    return (
        <Sheet open={open} onOpenChange={props.onOpenChange}>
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
        </Sheet>
    )
}
