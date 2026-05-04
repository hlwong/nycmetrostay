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
  SelectValue,
} from "@/components/ui/select"
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet"
import { Separator } from "@/components/ui/separator"
import { Textarea } from "@/components/ui/textarea"
import { XIcon } from "@phosphor-icons/react"

type ApartmentSnapshot = {
  id: string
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
}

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
  mode: "create" | "edit"
  apartment: ApartmentSnapshot | null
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

const blankDraft: ApartmentDraft = {
  address: "",
  neighborhood: "",
  rent: "",
  beds: "",
  baths: "",
  sqft: "",
  transit: "",
  score: "",
  status: "",
  note: "",
  amenities: "",
  selected: true,
}

function splitAmenities(value: string) {
  return value
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean)
}

function draftFromApartment(
  apartment: ApartmentSnapshot | null,
  mode: "create" | "edit",
) {
  if (mode === "edit" && apartment) {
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
      selected: true,
    }
  }

  return blankDraft
}

function ApartmentEditorForm(props: AddApartmentSheetProps) {
  const { mode, apartment, existingAddresses, onOpenChange, onSaveApartment } = props
  const [draft, setDraft] = useState<ApartmentDraft>(() => draftFromApartment(apartment, mode))

  const duplicateAddress = useMemo(() => {
    const normalizedAddress = draft.address.trim().toLowerCase()
    if (!normalizedAddress) {
      return false
    }

    return existingAddresses.some((entry) => {
      if (mode === "edit" && apartment?.id === entry.id) {
        return false
      }

      return entry.address.trim().toLowerCase() === normalizedAddress
    })
  }, [apartment?.id, draft.address, existingAddresses, mode])

  const canSubmit = draft.address.trim().length > 0

  return (
    <SheetContent side="right" className="w-full sm:max-w-lg" showCloseButton={false}>
      <SheetHeader className="border-b px-6 py-5">
        <div className="flex items-start justify-between gap-3">
          <div className="flex flex-col gap-1">
            <SheetTitle>{mode === "edit" ? "Edit apartment" : "Add apartment"}</SheetTitle>
            <SheetDescription>
              {mode === "edit"
                ? "Update the selected listing and keep the workspace in sync."
                : "Add a listing into the workspace and keep the browsing context intact."}
            </SheetDescription>
          </div>
          <div className="flex items-start gap-2">
            <Badge variant="secondary">{mode === "edit" ? "Edit" : "Create"}</Badge>
            <SheetClose asChild>
              <Button variant="ghost" size="icon-sm" className="bg-secondary">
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
              onChange={(event) => {
                setDraft((current) => ({ ...current, address: event.target.value }))
              }}
              placeholder="92 E 7th St"
            />
            {duplicateAddress ? (
              <p className="text-sm text-destructive">That address already exists in the list.</p>
            ) : null}
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <div className="flex flex-col gap-2">
              <Label htmlFor="neighborhood">Neighborhood</Label>
              <Input
                id="neighborhood"
                value={draft.neighborhood}
                onChange={(event) =>
                  setDraft((current) => ({ ...current, neighborhood: event.target.value }))
                }
                placeholder="East Village"
              />
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="transit">Transit</Label>
              <Input
                id="transit"
                value={draft.transit}
                onChange={(event) =>
                  setDraft((current) => ({ ...current, transit: event.target.value }))
                }
                placeholder="5 min to Astor Pl"
              />
            </div>
          </div>

          <div className="grid gap-4 md:grid-cols-3">
            <div className="flex flex-col gap-2">
              <Label htmlFor="rent">Rent</Label>
              <Input
                id="rent"
                type="number"
                value={draft.rent}
                onChange={(event) => setDraft((current) => ({ ...current, rent: event.target.value }))}
                placeholder="4285"
              />
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="sqft">Sqft</Label>
              <Input
                id="sqft"
                type="number"
                value={draft.sqft}
                onChange={(event) => setDraft((current) => ({ ...current, sqft: event.target.value }))}
                placeholder="590"
              />
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="score">Score</Label>
              <Input
                id="score"
                type="number"
                value={draft.score}
                onChange={(event) => setDraft((current) => ({ ...current, score: event.target.value }))}
                placeholder="90"
              />
            </div>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <div className="flex flex-col gap-2">
              <Label htmlFor="beds">Beds</Label>
              <Select
                value={draft.beds}
                onValueChange={(value) => setDraft((current) => ({ ...current, beds: value }))}
              >
                <SelectTrigger id="beds" className="w-full">
                  <SelectValue placeholder="Select beds" />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    <SelectItem value="Unknown">Unknown</SelectItem>
                    <SelectItem value="Studio">Studio</SelectItem>
                    <SelectItem value="1 bed">1 bed</SelectItem>
                    <SelectItem value="2 bed">2 bed</SelectItem>
                    <SelectItem value="3 bed">3 bed</SelectItem>
                  </SelectGroup>
                </SelectContent>
              </Select>
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="baths">Baths</Label>
              <Select
                value={draft.baths}
                onValueChange={(value) => setDraft((current) => ({ ...current, baths: value }))}
              >
                <SelectTrigger id="baths" className="w-full">
                  <SelectValue placeholder="Select baths" />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    <SelectItem value="Unknown">Unknown</SelectItem>
                    <SelectItem value="1 bath">1 bath</SelectItem>
                    <SelectItem value="1.5 bath">1.5 bath</SelectItem>
                    <SelectItem value="2 bath">2 bath</SelectItem>
                  </SelectGroup>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <Label htmlFor="status">Status</Label>
            <Select
              value={draft.status}
              onValueChange={(value) => setDraft((current) => ({ ...current, status: value }))}
            >
              <SelectTrigger id="status" className="w-full">
                <SelectValue placeholder="Select status" />
              </SelectTrigger>
              <SelectContent>
                <SelectGroup>
                  <SelectItem value="Unspecified">Unspecified</SelectItem>
                  <SelectItem value="New">New</SelectItem>
                  <SelectItem value="Top match">Top match</SelectItem>
                  <SelectItem value="Good value">Good value</SelectItem>
                  <SelectItem value="Fast move">Fast move</SelectItem>
                  <SelectItem value="Shared option">Shared option</SelectItem>
                  <SelectItem value="Walkable">Walkable</SelectItem>
                </SelectGroup>
              </SelectContent>
            </Select>
          </div>

          <div className="flex flex-col gap-2">
            <Label htmlFor="amenities">Amenities</Label>
            <Textarea
              id="amenities"
              value={draft.amenities}
              onChange={(event) =>
                setDraft((current) => ({ ...current, amenities: event.target.value }))
              }
              placeholder="Laundry, Elevator, Pets"
            />
          </div>

          <div className="flex flex-col gap-2">
            <Label htmlFor="note">Note</Label>
            <Textarea
              id="note"
              value={draft.note}
              onChange={(event) => setDraft((current) => ({ ...current, note: event.target.value }))}
              placeholder="Short note about why this apartment matters."
            />
          </div>

          <Separator />

          <label className="flex items-center gap-3 rounded-2xl border border-border/70 bg-muted/20 px-3 py-3 text-sm">
            <Checkbox
              checked={draft.selected}
              onCheckedChange={(checked) =>
                setDraft((current) => ({
                  ...current,
                  selected: checked === true,
                }))
              }
            />
            <span>Make this the selected apartment after saving</span>
          </label>
        </div>
      </div>

      <SheetFooter className="border-t px-6 py-4">
        <div className="flex w-full flex-col gap-3 sm:flex-row sm:justify-end">
          <SheetClose asChild>
            <Button variant="outline" type="button">
              Cancel
            </Button>
          </SheetClose>
          <Button
            type="button"
            disabled={!canSubmit}
            onClick={() => {
              if (duplicateAddress) {
                return
              }

              const nextApartment = {
                id: mode === "edit" ? apartment?.id : undefined,
                address: draft.address.trim(),
                neighborhood: draft.neighborhood.trim() || "Unassigned",
                rent: Number(draft.rent) || 0,
                beds: draft.beds.trim() || "Unknown",
                baths: draft.baths.trim() || "Unknown",
                sqft: Number(draft.sqft) || 0,
                score: Number(draft.score) || 0,
                status: draft.status.trim() || "Unspecified",
                transit: draft.transit.trim() || "Not set",
                note: draft.note.trim(),
                amenities: splitAmenities(draft.amenities),
                selected: draft.selected,
              }

              onSaveApartment(nextApartment)
              onOpenChange(false)
            }}
          >
            {mode === "edit" ? "Save changes" : "Add apartment"}
          </Button>
        </div>
      </SheetFooter>
    </SheetContent>
  )
}

export function AddApartmentSheet(props: AddApartmentSheetProps) {
  const { open, mode, apartment } = props

  return (
    <Sheet open={open} onOpenChange={props.onOpenChange}>
      {open ? (
        <ApartmentEditorForm key={`${mode}-${apartment?.id ?? "new"}`} {...props} />
      ) : null}
    </Sheet>
  )
}
