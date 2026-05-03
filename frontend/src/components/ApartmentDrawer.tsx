import { type ReactNode, useCallback, useEffect, useRef, useState } from "react"
import { applyVendorSuggestion } from "../apartment-utils"
import {
    canOpenCommuteInGoogleMaps,
    canOpenGoogleMapsForApartment
} from "../googleMaps"
import type {
    ApartmentDraft,
    DrawerMode,
    DrawerProvenance,
    RefreshDomain
} from "../types"
import {
    computeFinalDecisionScore,
    computeReviewAdjustment,
    confidenceLabels,
    formatCount,
    formatCurrency,
    formatFeatureValue,
    formatLaundryValue,
    formatListingSource,
    formatScore,
    formatTimestamp,
    joinTagString,
    mustHaveLabels,
    splitTagString,
    workflowLabels
} from "../workbench"
import { Badge } from "./ui/badge"
import { Button } from "./ui/button"
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle
} from "./ui/card"
import { Field, FieldGroup, FieldLabel } from "./ui/field"
import { Input } from "./ui/input"
import {
    Select,
    SelectContent,
    SelectGroup,
    SelectItem,
    SelectTrigger,
    SelectValue
} from "./ui/select"
import {
    Sheet,
    SheetContent,
    SheetDescription,
    SheetFooter,
    SheetHeader,
    SheetTitle
} from "./ui/sheet"
import { Textarea } from "./ui/textarea"

export function TagList({
    tone,
    values
}: {
    tone: "positive" | "warning"
    values: string[]
}) {
    return (
        <div className="flex flex-wrap gap-2">
            {values.map(value => (
                <Badge
                    className={
                        tone === "positive"
                            ? "border-[var(--accent-strong)]/20 bg-[var(--accent-soft)] text-[var(--accent-strong)]"
                            : "border-[var(--warning-border)] bg-[var(--warning-soft)] text-[var(--warning)]"
                    }
                    key={value}
                    variant="secondary"
                >
                    {value}
                </Badge>
            ))}
        </div>
    )
}

function DrawerSectionCard({
    description,
    title,
    children
}: {
    description?: string
    title: string
    children: ReactNode
}) {
    return (
        <Card size="sm" className="overflow-hidden">
            <CardHeader className="gap-1.5">
                <CardTitle>{title}</CardTitle>
                {description ? (
                    <CardDescription>{description}</CardDescription>
                ) : null}
            </CardHeader>
            <CardContent>{children}</CardContent>
        </Card>
    )
}

function ApartmentDrawer({
    apartment,
    busy,
    mode,
    provenance,
    commuteDestination,
    onClose,
    onRestoreFocus,
    onOpenApartmentGoogleMaps,
    onOpenCommuteGoogleMaps,
    onRefresh,
    onSave
}: {
    apartment: ApartmentDraft
    busy: boolean
    mode: DrawerMode
    provenance: DrawerProvenance
    commuteDestination: string
    onClose: () => void
    onRestoreFocus: () => void
    onOpenApartmentGoogleMaps: (apartmentId: number) => void
    onOpenCommuteGoogleMaps: (apartmentId: number) => void
    onRefresh: (apartmentId: number, domains?: RefreshDomain[]) => void
    onSave: (apartment: ApartmentDraft, isNew: boolean) => void
}) {
    const [draft, setDraft] = useState<ApartmentDraft>(apartment)
    const panelRef = useRef<HTMLDivElement | null>(null)

    useEffect(() => {
        setDraft(apartment)
    }, [apartment])

    const focusPrimaryField = useCallback(() => {
        const panel = panelRef.current
        if (!panel) {
            return
        }

        const firstField = panel.querySelector<HTMLElement>(
            "input:not([type='hidden']), select, textarea"
        )
        ;(firstField ?? panel).focus({ preventScroll: true })
    }, [])

    useEffect(() => {
        const frame = window.requestAnimationFrame(() => {
            focusPrimaryField()
        })

        return () => window.cancelAnimationFrame(frame)
    }, [focusPrimaryField])

    const isNew = mode === "add"
    const previewAdjustment = computeReviewAdjustment(draft)
    const previewFinal = computeFinalDecisionScore(draft)
    const sourceLabels: Record<DrawerProvenance["sourceState"], string> = {
        api: "Live backend data",
        cache: "Cached browser snapshot",
        demo: "Demo fallback"
    }
    const originLabels: Record<DrawerProvenance["origin"], string> = {
        board: "Board tab",
        map: "Map tab"
    }
    const refreshDomains =
        provenance.origin === "map"
            ? (["map_data"] as RefreshDomain[])
            : undefined
    const canOpenApartmentMap = canOpenGoogleMapsForApartment(draft)
    const canOpenCommuteMap = canOpenCommuteInGoogleMaps(draft, {
        commuteDestination
    })
    const drawerTitle = draft.addressInput || "Apartment details"

    function updateDraft<K extends keyof ApartmentDraft>(
        key: K,
        value: ApartmentDraft[K]
    ) {
        setDraft(current => ({
            ...current,
            [key]: value
        }))
    }

    return (
        <Sheet open onOpenChange={open => !open && onClose()}>
            <SheetContent
                className="max-w-none border-l-0 p-0 sm:max-w-[640px]"
                aria-labelledby="apartment-drawer-title"
                showCloseButton={false}
                side="right"
                ref={panelRef}
                onOpenAutoFocus={event => {
                    event.preventDefault()
                    focusPrimaryField()
                }}
                onCloseAutoFocus={event => {
                    event.preventDefault()
                    onRestoreFocus()
                }}
            >
                <SheetTitle className="sr-only">{drawerTitle}</SheetTitle>
                <SheetHeader className="flex items-start justify-between gap-4 border-b bg-background/95 p-4 backdrop-blur">
                    <div>
                        <p className="eyebrow">
                            {mode === "review"
                                ? "Review Workflow"
                                : isNew
                                  ? "New Apartment"
                                  : "Edit Apartment"}
                        </p>
                        <h2
                            className="text-base font-medium text-foreground"
                            id="apartment-drawer-title"
                        >
                            {drawerTitle}
                        </h2>
                        <SheetDescription className="sr-only">
                            Apartment editing drawer
                        </SheetDescription>
                    </div>
                    <Button variant="secondary" type="button" onClick={onClose}>
                        Close
                    </Button>
                </SheetHeader>

                <Card
                    size="sm"
                    className={`mt-4 overflow-hidden${provenance.origin === "map" ? " border-[var(--primary)]/20" : ""}`}
                    aria-label="Drawer source and provenance"
                >
                    <CardContent className="flex flex-wrap items-start justify-between gap-4 p-4">
                        <div className="flex flex-col gap-2">
                            <Badge variant="secondary" className="w-fit">
                                Source
                            </Badge>
                            <strong>
                                {sourceLabels[provenance.sourceState]}
                            </strong>
                            <span>
                                Opened from {originLabels[provenance.origin]}
                            </span>
                        </div>
                        {provenance.origin === "map" ? (
                            <div className="flex max-w-[260px] flex-col gap-2">
                                <Badge variant="secondary" className="w-fit">
                                    Map freshness
                                </Badge>
                                <span className="text-sm text-muted-foreground">
                                    Cached map data can be refreshed from here.
                                </span>
                                <Button
                                    variant="secondary"
                                    size="sm"
                                    type="button"
                                    disabled={busy}
                                    onClick={() =>
                                        onRefresh(apartment.id, ["map_data"])
                                    }
                                >
                                    Refresh map data
                                </Button>
                            </div>
                        ) : null}
                    </CardContent>
                </Card>

                <div className="drawer-body">
                    <DrawerSectionCard
                        description="Address, listing URL, and core specs."
                        title="Basic info"
                    >
                        <FieldGroup>
                            <Field>
                                <FieldLabel htmlFor="drawer-address">
                                    Address
                                </FieldLabel>
                                <Input
                                    autoFocus
                                    id="drawer-address"
                                    value={draft.addressInput}
                                    onChange={event =>
                                        updateDraft(
                                            "addressInput",
                                            event.target.value
                                        )
                                    }
                                />
                            </Field>
                            <Field>
                                <FieldLabel htmlFor="drawer-listing-url">
                                    Listing URL
                                </FieldLabel>
                                <Input
                                    id="drawer-listing-url"
                                    value={draft.listingUrl}
                                    onChange={event =>
                                        updateDraft(
                                            "listingUrl",
                                            event.target.value
                                        )
                                    }
                                />
                            </Field>
                        </FieldGroup>
                        <p className="text-sm text-muted-foreground">
                            Listing source:{" "}
                            <strong>
                                {formatListingSource(
                                    draft.sourceName,
                                    draft.sourceListingId
                                )}
                            </strong>
                        </p>
                        <FieldGroup className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
                            <Field>
                                <FieldLabel htmlFor="drawer-rent">
                                    Rent
                                </FieldLabel>
                                <Input
                                    id="drawer-rent"
                                    type="number"
                                    value={draft.rent ?? ""}
                                    onChange={event =>
                                        updateDraft(
                                            "rent",
                                            event.target.value
                                                ? Number(event.target.value)
                                                : null
                                        )
                                    }
                                />
                            </Field>
                            <Field>
                                <FieldLabel htmlFor="drawer-bedrooms">
                                    Bedrooms
                                </FieldLabel>
                                <Input
                                    id="drawer-bedrooms"
                                    type="number"
                                    step="0.5"
                                    value={draft.bedrooms ?? ""}
                                    onChange={event =>
                                        updateDraft(
                                            "bedrooms",
                                            event.target.value
                                                ? Number(event.target.value)
                                                : null
                                        )
                                    }
                                />
                            </Field>
                            <Field>
                                <FieldLabel htmlFor="drawer-bathrooms">
                                    Bathrooms
                                </FieldLabel>
                                <Input
                                    id="drawer-bathrooms"
                                    type="number"
                                    step="0.5"
                                    value={draft.bathrooms ?? ""}
                                    onChange={event =>
                                        updateDraft(
                                            "bathrooms",
                                            event.target.value
                                                ? Number(event.target.value)
                                                : null
                                        )
                                    }
                                />
                            </Field>
                            <Field>
                                <FieldLabel htmlFor="drawer-square-feet">
                                    Square feet
                                </FieldLabel>
                                <Input
                                    id="drawer-square-feet"
                                    type="number"
                                    value={draft.squareFeet ?? ""}
                                    onChange={event =>
                                        updateDraft(
                                            "squareFeet",
                                            event.target.value
                                                ? Number(event.target.value)
                                                : null
                                        )
                                    }
                                />
                            </Field>
                        </FieldGroup>
                    </DrawerSectionCard>

                    <DrawerSectionCard
                        description="Status, confidence, notes, and tag annotations."
                        title="Workflow and annotations"
                    >
                        <FieldGroup>
                            <Field>
                                <FieldLabel>Workflow status</FieldLabel>
                                <Select
                                    value={draft.workflowStatus}
                                    onValueChange={value =>
                                        updateDraft(
                                            "workflowStatus",
                                            value as ApartmentDraft["workflowStatus"]
                                        )
                                    }
                                >
                                    <SelectTrigger aria-label="Workflow status">
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectGroup>
                                            {Object.entries(workflowLabels).map(
                                                ([value, label]) => (
                                                    <SelectItem
                                                        key={value}
                                                        value={value}
                                                    >
                                                        {label}
                                                    </SelectItem>
                                                )
                                            )}
                                        </SelectGroup>
                                    </SelectContent>
                                </Select>
                            </Field>
                            <Field>
                                <FieldLabel>Must-have status</FieldLabel>
                                <Select
                                    value={draft.mustHaveState}
                                    onValueChange={value =>
                                        updateDraft(
                                            "mustHaveState",
                                            value as ApartmentDraft["mustHaveState"]
                                        )
                                    }
                                >
                                    <SelectTrigger aria-label="Must-have status">
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectGroup>
                                            {Object.entries(mustHaveLabels).map(
                                                ([value, label]) => (
                                                    <SelectItem
                                                        key={value}
                                                        value={value}
                                                    >
                                                        {label}
                                                    </SelectItem>
                                                )
                                            )}
                                        </SelectGroup>
                                    </SelectContent>
                                </Select>
                            </Field>
                            <Field>
                                <FieldLabel>Confidence</FieldLabel>
                                <Select
                                    value={draft.confidence}
                                    onValueChange={value =>
                                        updateDraft(
                                            "confidence",
                                            value as ApartmentDraft["confidence"]
                                        )
                                    }
                                >
                                    <SelectTrigger aria-label="Confidence">
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectGroup>
                                            {Object.entries(
                                                confidenceLabels
                                            ).map(([value, label]) => (
                                                <SelectItem
                                                    key={value}
                                                    value={value}
                                                >
                                                    {label}
                                                </SelectItem>
                                            ))}
                                        </SelectGroup>
                                    </SelectContent>
                                </Select>
                            </Field>
                            <Field>
                                <FieldLabel htmlFor="drawer-positive-tags">
                                    Positive tags
                                </FieldLabel>
                                <Input
                                    id="drawer-positive-tags"
                                    value={joinTagString(draft.positiveTags)}
                                    onChange={event =>
                                        updateDraft(
                                            "positiveTags",
                                            splitTagString(event.target.value)
                                        )
                                    }
                                    placeholder="sunny living room, good layout"
                                />
                            </Field>
                            <Field>
                                <FieldLabel htmlFor="drawer-warning-tags">
                                    Warning tags
                                </FieldLabel>
                                <Input
                                    id="drawer-warning-tags"
                                    value={joinTagString(draft.warningTags)}
                                    onChange={event =>
                                        updateDraft(
                                            "warningTags",
                                            splitTagString(event.target.value)
                                        )
                                    }
                                    placeholder="street noise, small bedroom"
                                />
                            </Field>
                            <Field>
                                <FieldLabel htmlFor="drawer-short-note">
                                    Short note
                                </FieldLabel>
                                <Textarea
                                    id="drawer-short-note"
                                    rows={2}
                                    value={draft.shortNote}
                                    onChange={event =>
                                        updateDraft(
                                            "shortNote",
                                            event.target.value
                                        )
                                    }
                                />
                            </Field>
                            <Field>
                                <FieldLabel htmlFor="drawer-detailed-note">
                                    Detailed note
                                </FieldLabel>
                                <Textarea
                                    id="drawer-detailed-note"
                                    rows={4}
                                    value={draft.detailedNote}
                                    onChange={event =>
                                        updateDraft(
                                            "detailedNote",
                                            event.target.value
                                        )
                                    }
                                />
                            </Field>
                        </FieldGroup>
                    </DrawerSectionCard>

                    <DrawerSectionCard
                        description="Binary feature toggles and building details."
                        title="Features"
                    >
                        <FieldGroup className="grid gap-4 md:grid-cols-2 xl:grid-cols-5">
                            <FeatureSelect
                                label="Elevator"
                                value={draft.elevator}
                                onChange={value =>
                                    updateDraft("elevator", value)
                                }
                                options={[
                                    ["yes", "Yes"],
                                    ["no", "No"],
                                    ["unknown", "Unknown"]
                                ]}
                            />
                            <FeatureSelect
                                label="Laundry"
                                value={draft.laundry}
                                onChange={value =>
                                    updateDraft("laundry", value)
                                }
                                options={[
                                    ["in_unit", "In-unit"],
                                    ["in_building", "In-building"],
                                    ["none", "None"],
                                    ["unknown", "Unknown"]
                                ]}
                            />
                            <FeatureSelect
                                label="Dishwasher"
                                value={draft.dishwasher}
                                onChange={value =>
                                    updateDraft("dishwasher", value)
                                }
                                options={[
                                    ["yes", "Yes"],
                                    ["no", "No"],
                                    ["unknown", "Unknown"]
                                ]}
                            />
                            <FeatureSelect
                                label="Doorman"
                                value={draft.doorman}
                                onChange={value =>
                                    updateDraft("doorman", value)
                                }
                                options={[
                                    ["yes", "Yes"],
                                    ["no", "No"],
                                    ["unknown", "Unknown"]
                                ]}
                            />
                            <FeatureSelect
                                label="Live-in super"
                                value={draft.liveInSuper}
                                onChange={value =>
                                    updateDraft("liveInSuper", value)
                                }
                                options={[
                                    ["yes", "Yes"],
                                    ["no", "No"],
                                    ["unknown", "Unknown"]
                                ]}
                            />
                        </FieldGroup>
                    </DrawerSectionCard>

                    <DrawerSectionCard
                        description="Rate the apartment after seeing it."
                        title="Review workflow"
                    >
                        <FieldGroup className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
                            <RatingInput
                                label="Layout / Space Reality"
                                value={draft.layoutSpaceRating}
                                onChange={value =>
                                    updateDraft("layoutSpaceRating", value)
                                }
                            />
                            <RatingInput
                                label="Building / Common Areas"
                                value={draft.buildingCommonRating}
                                onChange={value =>
                                    updateDraft("buildingCommonRating", value)
                                }
                            />
                            <RatingInput
                                label="Street / Noise / Feel"
                                value={draft.streetNoiseRating}
                                onChange={value =>
                                    updateDraft("streetNoiseRating", value)
                                }
                            />
                            <RatingInput
                                label="Value After Seeing It"
                                value={draft.valueAfterSeeingRating}
                                onChange={value =>
                                    updateDraft("valueAfterSeeingRating", value)
                                }
                            />
                        </FieldGroup>
                        <div className="flex flex-wrap justify-between gap-4 rounded-2xl border border-border bg-muted/40 p-3">
                            <span>
                                Review adjustment preview:{" "}
                                <strong>
                                    {previewAdjustment == null
                                        ? "No review yet"
                                        : `${previewAdjustment > 0 ? "+" : ""}${previewAdjustment}`}
                                </strong>
                            </span>
                            <span>
                                Final decision preview:{" "}
                                <strong>
                                    {previewFinal == null
                                        ? "Search Fit only"
                                        : formatScore(previewFinal)}
                                </strong>
                            </span>
                        </div>
                    </DrawerSectionCard>

                    <DrawerSectionCard
                        description="Auto-calculated summary and refresh actions."
                        title="Computed context"
                    >
                        <div className="grid gap-3 md:grid-cols-2">
                            <div>
                                <span className="text-xs uppercase tracking-[0.14em] text-muted-foreground">
                                    Search Fit
                                </span>
                                <strong>
                                    {formatScore(draft.searchFitScore)}
                                </strong>
                            </div>
                            <div>
                                <span className="text-xs uppercase tracking-[0.14em] text-muted-foreground">
                                    Location Fit
                                </span>
                                <strong>
                                    {formatScore(draft.locationFit, 50)}
                                </strong>
                            </div>
                            <div>
                                <span className="text-xs uppercase tracking-[0.14em] text-muted-foreground">
                                    Apartment Spec Fit
                                </span>
                                <strong>
                                    {formatScore(draft.apartmentSpecFit, 50)}
                                </strong>
                            </div>
                            <div>
                                <span className="text-xs uppercase tracking-[0.14em] text-muted-foreground">
                                    Last vendor refresh
                                </span>
                                <strong>
                                    {formatTimestamp(draft.vendorRefreshedAt)}
                                </strong>
                            </div>
                        </div>
                        {!isNew ? (
                            <div className="flex flex-wrap gap-2 pt-2">
                                <Button
                                    variant="secondary"
                                    type="button"
                                    onClick={() =>
                                        onRefresh(draft.id, refreshDomains)
                                    }
                                >
                                    {provenance.origin === "map"
                                        ? "Refresh map data"
                                        : "Refresh this apartment"}
                                </Button>
                                <Button
                                    variant="secondary"
                                    type="button"
                                    onClick={() =>
                                        onOpenApartmentGoogleMaps(draft.id)
                                    }
                                    disabled={!canOpenApartmentMap}
                                >
                                    Open in Google Maps
                                </Button>
                                <Button
                                    variant="secondary"
                                    type="button"
                                    onClick={() =>
                                        onOpenCommuteGoogleMaps(draft.id)
                                    }
                                    disabled={!canOpenCommuteMap}
                                >
                                    Open commute in Google Maps
                                </Button>
                                {draft.vendorSuggestion ? (
                                    <Button
                                        variant="secondary"
                                        type="button"
                                        onClick={() =>
                                            setDraft(current =>
                                                applyVendorSuggestion(current)
                                            )
                                        }
                                    >
                                        Apply imported details
                                    </Button>
                                ) : null}
                            </div>
                        ) : null}
                    </DrawerSectionCard>

                    {draft.vendorSuggestion ? (
                        <DrawerSectionCard
                            description="Imported listing details stay advisory until applied."
                            title="Imported details ready for review"
                        >
                            <div className="grid gap-3 md:grid-cols-2">
                                <div>
                                    <span className="text-xs uppercase tracking-[0.14em] text-muted-foreground">
                                        Source
                                    </span>
                                    <strong>
                                        {draft.vendorSuggestion.sourceName ||
                                            "Vendor"}
                                    </strong>
                                </div>
                                <div>
                                    <span className="text-xs uppercase tracking-[0.14em] text-muted-foreground">
                                        Confidence
                                    </span>
                                    <strong>
                                        {
                                            confidenceLabels[
                                                draft.vendorSuggestion
                                                    .confidence
                                            ]
                                        }
                                    </strong>
                                </div>
                                <div>
                                    <span className="text-xs uppercase tracking-[0.14em] text-muted-foreground">
                                        Rent
                                    </span>
                                    <strong>
                                        {formatCurrency(
                                            draft.vendorSuggestion.rent || null
                                        )}
                                    </strong>
                                </div>
                                <div>
                                    <span className="text-xs uppercase tracking-[0.14em] text-muted-foreground">
                                        Beds/Baths
                                    </span>
                                    <strong>{`${formatCount(draft.vendorSuggestion.bedrooms || null, "bd")} / ${formatCount(draft.vendorSuggestion.bathrooms || null, "ba")}`}</strong>
                                </div>
                                <div>
                                    <span className="text-xs uppercase tracking-[0.14em] text-muted-foreground">
                                        Square feet
                                    </span>
                                    <strong>
                                        {formatCount(
                                            draft.vendorSuggestion.squareFeet ||
                                                null,
                                            "sq ft"
                                        )}
                                    </strong>
                                </div>
                                <div>
                                    <span className="text-xs uppercase tracking-[0.14em] text-muted-foreground">
                                        Features
                                    </span>
                                    <strong>{`${formatFeatureValue(draft.vendorSuggestion.elevator)} elevator · ${formatLaundryValue(draft.vendorSuggestion.laundry)}`}</strong>
                                </div>
                            </div>
                        </DrawerSectionCard>
                    ) : null}
                </div>

                <SheetFooter className="flex flex-wrap justify-end gap-3 border-t bg-background/95 p-4 backdrop-blur">
                    <Button variant="secondary" type="button" onClick={onClose}>
                        Cancel
                    </Button>
                    <Button
                        type="button"
                        onClick={() => onSave(draft, isNew)}
                        disabled={busy || !draft.addressInput.trim()}
                    >
                        {busy
                            ? "Saving…"
                            : isNew
                              ? "Add apartment"
                              : "Save changes"}
                    </Button>
                </SheetFooter>
            </SheetContent>
        </Sheet>
    )
}

function RatingInput({
    label,
    onChange,
    value
}: {
    label: string
    onChange: (value: number) => void
    value: number
}) {
    return (
        <Field>
            <FieldLabel>{label}</FieldLabel>
            <Select
                value={String(value)}
                onValueChange={next => onChange(Number(next))}
            >
                <SelectTrigger aria-label={label}>
                    <SelectValue />
                </SelectTrigger>
                <SelectContent>
                    <SelectGroup>
                        <SelectItem value="0">Not rated</SelectItem>
                        <SelectItem value="1">1</SelectItem>
                        <SelectItem value="2">2</SelectItem>
                        <SelectItem value="3">3</SelectItem>
                        <SelectItem value="4">4</SelectItem>
                        <SelectItem value="5">5</SelectItem>
                    </SelectGroup>
                </SelectContent>
            </Select>
        </Field>
    )
}

function FeatureSelect<T extends string>({
    label,
    onChange,
    options,
    value
}: {
    label: string
    onChange: (value: T) => void
    options: Array<[T, string]>
    value: T
}) {
    return (
        <Field>
            <FieldLabel>{label}</FieldLabel>
            <Select value={value} onValueChange={next => onChange(next as T)}>
                <SelectTrigger aria-label={label}>
                    <SelectValue />
                </SelectTrigger>
                <SelectContent>
                    <SelectGroup>
                        {options.map(([optionValue, optionLabel]) => (
                            <SelectItem key={optionValue} value={optionValue}>
                                {optionLabel}
                            </SelectItem>
                        ))}
                    </SelectGroup>
                </SelectContent>
            </Select>
        </Field>
    )
}

export default ApartmentDrawer
