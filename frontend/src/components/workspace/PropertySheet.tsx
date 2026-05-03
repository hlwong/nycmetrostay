import {
    canOpenCommuteInGoogleMaps,
    canOpenGoogleMapsForApartment,
    canOpenPoiInGoogleMaps
} from "../../googleMaps"
import { hasRenderableApartmentCoordinates } from "../../map/map-shell-contract"
import type {
    Apartment,
    DrawerOrigin,
    MapDataApartment,
    MapPoiPoint,
    Preferences
} from "../../types"
import {
    confidenceLabels,
    formatCount,
    formatCurrency,
    formatFeatureValue,
    formatLaundryValue,
    formatListingSource,
    formatMinutes,
    formatScore,
    formatTimestamp,
    workflowLabels
} from "../../workbench"
import { Badge } from "../ui/badge"
import { Button } from "../ui/button"
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle
} from "../ui/card"
import { Empty, EmptyDescription, EmptyTitle } from "../ui/empty"
import { Separator } from "../ui/separator"
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow
} from "../ui/table"

function formatPoiDistance(distanceM: number): string {
    if (!Number.isFinite(distanceM) || distanceM <= 0) {
        return "Distance unknown"
    }
    return `${Math.round(distanceM)} m away`
}

function formatOriginLabel(origin: DrawerOrigin): string {
    return origin === "map" ? "Selected from map" : "Selected from results"
}

function SectionCard({
    title,
    description,
    children
}: {
    title: string
    description?: string
    children: React.ReactNode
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

function MetricGrid({
    items
}: {
    items: Array<{ label: string; value: React.ReactNode }>
}) {
    return (
        <dl className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
            {items.map(item => (
                <div
                    key={item.label}
                    className="rounded-2xl border border-[var(--border)] bg-[var(--surface-muted)] p-3"
                >
                    <dt className="text-xs uppercase tracking-[0.14em] text-[var(--muted-foreground)]">
                        {item.label}
                    </dt>
                    <dd className="mt-1 text-sm font-medium text-[var(--foreground)]">
                        {item.value}
                    </dd>
                </div>
            ))}
        </dl>
    )
}

function PoiTable({
    apartment,
    onShowPoi,
    onOpenPoiGoogleMaps
}: {
    apartment: MapDataApartment
    onShowPoi: (poi: MapPoiPoint) => void
    onOpenPoiGoogleMaps: (poi: MapPoiPoint) => void
}) {
    return (
        <Table>
            <TableHeader>
                <TableRow>
                    <TableHead>Place</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead>Distance</TableHead>
                    <TableHead>Actions</TableHead>
                </TableRow>
            </TableHeader>
            <TableBody>
                {apartment.poiPoints.map(point => (
                    <TableRow key={point.id}>
                        <TableCell>{point.name}</TableCell>
                        <TableCell>{point.type}</TableCell>
                        <TableCell>
                            {formatPoiDistance(point.distanceM)}
                        </TableCell>
                        <TableCell>
                            <div className="flex flex-wrap gap-2">
                                <Button
                                    variant="ghost"
                                    size="sm"
                                    type="button"
                                    onClick={() => onShowPoi(point)}
                                >
                                    Show on map
                                </Button>
                                <Button
                                    variant="ghost"
                                    size="sm"
                                    type="button"
                                    onClick={() => onOpenPoiGoogleMaps(point)}
                                    disabled={!canOpenPoiInGoogleMaps(point)}
                                >
                                    Open in Google Maps
                                </Button>
                            </div>
                        </TableCell>
                    </TableRow>
                ))}
            </TableBody>
        </Table>
    )
}

export function PropertySheet({
    apartment,
    compareApartmentIds,
    mapApartment,
    origin,
    preferences,
    onClose,
    onEdit,
    onOpenApartmentGoogleMaps,
    onOpenCommuteGoogleMaps,
    onOpenReview,
    onRefresh,
    onShowPoi,
    onToggleCompare,
    onOpenPoiGoogleMaps
}: {
    apartment: Apartment | null
    compareApartmentIds: number[]
    mapApartment: MapDataApartment | null
    origin: DrawerOrigin
    preferences: Preferences
    onClose: () => void
    onEdit: (apartmentId: number) => void
    onOpenApartmentGoogleMaps: (apartmentId: number) => void
    onOpenCommuteGoogleMaps: (apartmentId: number) => void
    onOpenPoiGoogleMaps: (poi: MapPoiPoint) => void
    onOpenReview: (apartmentId: number) => void
    onRefresh: (apartmentId: number) => void
    onShowPoi: (poi: MapPoiPoint) => void
    onToggleCompare: (apartmentId: number) => void
}) {
    if (apartment == null) {
        return (
            <aside>
                <Card className="p-6">
                    <Empty className="border border-dashed">
                        <EmptyTitle>No apartment selected</EmptyTitle>
                        <EmptyDescription>
                            Select an apartment from the results pane or the map
                            to open its property sheet.
                        </EmptyDescription>
                    </Empty>
                </Card>
            </aside>
        )
    }

    const canOpenApartmentMap = canOpenGoogleMapsForApartment(apartment)
    const canOpenCommuteMap = canOpenCommuteInGoogleMaps(apartment, preferences)

    return (
        <aside>
            <Card className="overflow-hidden p-0">
                <CardHeader className="flex flex-row items-start justify-between gap-4 space-y-0 pb-0">
                    <div className="space-y-1.5">
                        <p className="eyebrow">Property Sheet</p>
                        <h2 className="text-2xl font-semibold tracking-[-0.03em] text-[var(--foreground)]">
                            {apartment.addressInput}
                        </h2>
                    </div>
                    <Button
                        variant="ghost"
                        size="sm"
                        type="button"
                        onClick={onClose}
                    >
                        Close
                    </Button>
                </CardHeader>
                <CardContent className="flex flex-col gap-4 pt-4">
                    <div className="flex flex-wrap items-center gap-2 rounded-[18px] border border-[var(--border)] bg-[var(--surface-muted)] p-3">
                        <Badge
                            className={`${
                                apartment.workflowStatus === "rejected"
                                    ? "border-[var(--danger-border)] bg-[var(--danger-soft)] text-[var(--danger)]"
                                    : ""
                            }`}
                        >
                            {workflowLabels[apartment.workflowStatus]}
                        </Badge>
                        <Badge>{confidenceLabels[apartment.confidence]}</Badge>
                        <Badge>{formatOriginLabel(origin)}</Badge>
                        <span className="ml-auto text-sm font-medium text-[var(--foreground)]">
                            {formatCurrency(apartment.rent)}
                        </span>
                    </div>

                    <div className="flex flex-wrap gap-2">
                        <Button
                            variant="secondary"
                            size="sm"
                            type="button"
                            onClick={() => onEdit(apartment.id)}
                        >
                            Edit details
                        </Button>
                        <Button
                            variant="secondary"
                            size="sm"
                            type="button"
                            onClick={() => onOpenReview(apartment.id)}
                        >
                            Review
                        </Button>
                        <Button
                            variant="secondary"
                            size="sm"
                            type="button"
                            onClick={() => onRefresh(apartment.id)}
                        >
                            {origin === "map"
                                ? "Refresh map data"
                                : "Refresh apartment"}
                        </Button>
                        <Button
                            variant={
                                compareApartmentIds.includes(apartment.id)
                                    ? "default"
                                    : "secondary"
                            }
                            size="sm"
                            type="button"
                            aria-pressed={compareApartmentIds.includes(
                                apartment.id
                            )}
                            onClick={() => onToggleCompare(apartment.id)}
                        >
                            {compareApartmentIds.includes(apartment.id)
                                ? "In compare set"
                                : "Add to compare"}
                        </Button>
                    </div>

                    <SectionCard title="Overview">
                        <MetricGrid
                            items={[
                                {
                                    label: "Status",
                                    value: workflowLabels[
                                        apartment.workflowStatus
                                    ]
                                },
                                {
                                    label: "Confidence",
                                    value: confidenceLabels[
                                        apartment.confidence
                                    ]
                                },
                                {
                                    label: "Rent",
                                    value: formatCurrency(apartment.rent)
                                },
                                {
                                    label: "Beds/Baths",
                                    value: `${formatCount(apartment.bedrooms, "bd")} / ${formatCount(apartment.bathrooms, "ba")}`
                                }
                            ]}
                        />
                    </SectionCard>

                    <SectionCard title="Decision">
                        <MetricGrid
                            items={[
                                {
                                    label: "Search fit",
                                    value: formatScore(apartment.searchFitScore)
                                },
                                {
                                    label: "Final decision",
                                    value: formatScore(
                                        apartment.finalDecisionScore
                                    )
                                },
                                {
                                    label: "Commute",
                                    value: formatMinutes(
                                        apartment.computed.commuteMinutes
                                    )
                                },
                                {
                                    label: "Subway access",
                                    value: formatMinutes(
                                        apartment.computed.nearestSubwayMinutes
                                    )
                                }
                            ]}
                        />
                    </SectionCard>

                    <SectionCard
                        title="Location"
                        description="Map status, source, and nearby places."
                    >
                        <div className="flex flex-wrap gap-2">
                            <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface-muted)] px-3 py-2">
                                <div className="text-xs uppercase tracking-[0.14em] text-[var(--muted-foreground)]">
                                    Map status
                                </div>
                                <div className="mt-1 text-sm font-medium text-[var(--foreground)]">
                                    {hasRenderableApartmentCoordinates(
                                        apartment
                                    )
                                        ? "Visible on map"
                                        : "Pending coordinates"}
                                </div>
                            </div>
                            <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface-muted)] px-3 py-2">
                                <div className="text-xs uppercase tracking-[0.14em] text-[var(--muted-foreground)]">
                                    Listing source
                                </div>
                                <div className="mt-1 text-sm font-medium text-[var(--foreground)]">
                                    {formatListingSource(
                                        apartment.sourceName,
                                        apartment.sourceListingId
                                    )}
                                </div>
                            </div>
                            <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface-muted)] px-3 py-2">
                                <div className="text-xs uppercase tracking-[0.14em] text-[var(--muted-foreground)]">
                                    Last geocode
                                </div>
                                <div className="mt-1 text-sm font-medium text-[var(--foreground)]">
                                    {formatTimestamp(apartment.geocodedAt)}
                                </div>
                            </div>
                            <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface-muted)] px-3 py-2">
                                <div className="text-xs uppercase tracking-[0.14em] text-[var(--muted-foreground)]">
                                    POI context
                                </div>
                                <div className="mt-1 text-sm font-medium text-[var(--foreground)]">
                                    {mapApartment == null
                                        ? "No backend map snapshot"
                                        : `${mapApartment.poiPoints.length} nearby places`}
                                </div>
                            </div>
                        </div>
                        <Separator />
                        <div className="flex flex-wrap gap-2">
                            <Button
                                variant="secondary"
                                size="sm"
                                type="button"
                                onClick={() =>
                                    onOpenApartmentGoogleMaps(apartment.id)
                                }
                                disabled={!canOpenApartmentMap}
                            >
                                Open in Google Maps
                            </Button>
                            <Button
                                variant="secondary"
                                size="sm"
                                type="button"
                                onClick={() =>
                                    onOpenCommuteGoogleMaps(apartment.id)
                                }
                                disabled={!canOpenCommuteMap}
                            >
                                Open commute in Google Maps
                            </Button>
                        </div>
                        {mapApartment != null ? (
                            <PoiTable
                                apartment={mapApartment}
                                onShowPoi={onShowPoi}
                                onOpenPoiGoogleMaps={onOpenPoiGoogleMaps}
                            />
                        ) : (
                            <Empty>
                                <EmptyTitle>Map context pending</EmptyTitle>
                                <EmptyDescription>
                                    Nearby places will appear here once the
                                    backend has a current map snapshot for this
                                    apartment.
                                </EmptyDescription>
                            </Empty>
                        )}
                    </SectionCard>

                    <SectionCard title="Home details">
                        <MetricGrid
                            items={[
                                {
                                    label: "Square feet",
                                    value: formatCount(
                                        apartment.squareFeet,
                                        "sq ft"
                                    )
                                },
                                {
                                    label: "Elevator",
                                    value: formatFeatureValue(
                                        apartment.elevator
                                    )
                                },
                                {
                                    label: "Laundry",
                                    value: formatLaundryValue(apartment.laundry)
                                },
                                {
                                    label: "Dishwasher",
                                    value: formatFeatureValue(
                                        apartment.dishwasher
                                    )
                                }
                            ]}
                        />
                    </SectionCard>

                    <SectionCard title="Notes and review">
                        <div className="flex flex-col gap-3">
                            <p className="text-sm leading-6 text-[var(--foreground)]">
                                {apartment.shortNote || "No short note yet."}
                            </p>
                            <p className="text-sm leading-6 text-[var(--muted-foreground)]">
                                {apartment.detailedNote ||
                                    "No detailed note yet."}
                            </p>
                        </div>
                    </SectionCard>

                    <SectionCard title="Data provenance">
                        <MetricGrid
                            items={[
                                {
                                    label: "Vendor refresh",
                                    value: formatTimestamp(
                                        apartment.vendorRefreshedAt
                                    )
                                },
                                {
                                    label: "Commute refresh",
                                    value: formatTimestamp(
                                        apartment.commuteRefreshedAt
                                    )
                                },
                                {
                                    label: "POI refresh",
                                    value: formatTimestamp(
                                        apartment.poiRefreshedAt
                                    )
                                },
                                {
                                    label: "Reviewed",
                                    value: formatTimestamp(apartment.reviewedAt)
                                }
                            ]}
                        />
                    </SectionCard>
                </CardContent>
            </Card>
        </aside>
    )
}
