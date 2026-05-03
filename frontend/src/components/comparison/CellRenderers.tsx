import type { Apartment } from "../../types"
import {
    confidenceLabels,
    formatBedsBaths,
    formatCount,
    formatCurrency,
    formatFeatureValue,
    formatLaundryValue,
    formatListingSource,
    formatMinutes,
    formatPricePerSqft,
    formatScore,
    formatTime,
    formatTimestamp,
    mustHaveLabels,
    workflowLabels
} from "../../workbench"
import { TagList } from "../ApartmentDrawer"
import { Badge } from "../ui/badge"

export function formatContextRadiusSummary(
    cachedRadiusMiles: number,
    selectedRadiusMiles: number
) {
    if (!cachedRadiusMiles) {
        return `(no cached context, ${selectedRadiusMiles.toFixed(1)} mi selected)`
    }
    if (cachedRadiusMiles === selectedRadiusMiles) {
        return `within ${cachedRadiusMiles.toFixed(1)} mi`
    }
    return `[${cachedRadiusMiles.toFixed(1)} mi cached] [${selectedRadiusMiles.toFixed(1)} mi selected]`
}

export function renderContextFreshness(
    apartment: Apartment,
    selectedPoiRadiusMiles: number
) {
    const cachedRadius = apartment.computed.poiContext.radiusMiles
    const cachedTimestamp = apartment.poiRefreshedAt
    if (!cachedRadius) {
        return (
            <p className="text-sm text-muted-foreground">
                Current preference: {selectedPoiRadiusMiles.toFixed(1)} mi.
                Refresh to load context.
            </p>
        )
    }
    if (cachedRadius !== selectedPoiRadiusMiles) {
        return (
            <p className="text-sm text-muted-foreground">
                Current preference: {selectedPoiRadiusMiles.toFixed(1)} mi.
                Context is still based on the last {cachedRadius.toFixed(1)} mi
                refresh. Refresh to update.
            </p>
        )
    }
    return (
        <p className="text-sm text-muted-foreground">
            Last refreshed {formatTimestamp(cachedTimestamp)} at{" "}
            {cachedRadius.toFixed(1)} mi.
        </p>
    )
}

export function renderCell(
    rowId: string,
    apartment: Apartment,
    _selectedPoiRadiusMiles: number,
    commuteScenario?: { destination: string; hour: number; minute: number }
) {
    switch (rowId) {
        case "address":
            return (
                <>
                    <strong>
                        {apartment.addressNormalized || apartment.addressInput}
                    </strong>
                    <span>
                        {formatListingSource(
                            apartment.sourceName,
                            apartment.sourceListingId
                        )}
                    </span>
                </>
            )
        case "rent":
            return (
                <>
                    <strong>{formatCurrency(apartment.rent)}</strong>
                    <span>{formatCount(apartment.squareFeet, "sq ft")}</span>
                </>
            )
        case "pricePerSqft":
            return (
                <span>
                    {formatPricePerSqft(apartment.rent, apartment.squareFeet)}
                </span>
            )
        case "bedsBaths":
            return (
                <>
                    <strong>{formatBedsBaths(apartment)}</strong>
                    <span>{formatCount(apartment.squareFeet, "sq ft")}</span>
                </>
            )
        case "status":
            return (
                <>
                    <Badge
                        className={
                            apartment.workflowStatus === "rejected"
                                ? "border-[var(--danger-border)] bg-[var(--danger-soft)] text-[var(--danger)]"
                                : apartment.workflowStatus === "shortlist"
                                  ? "border-[var(--accent-strong)]/20 bg-[var(--accent-soft)] text-[var(--accent-strong)]"
                                  : "border-border bg-secondary text-secondary-foreground"
                        }
                    >
                        {workflowLabels[apartment.workflowStatus]}
                    </Badge>
                    <span>
                        {apartment.reviewedAt
                            ? `Reviewed ${formatTimestamp(apartment.reviewedAt)}`
                            : "Pre-tour only"}
                    </span>
                </>
            )
        case "searchFit":
            return (
                <>
                    <strong>{formatScore(apartment.searchFitScore)}</strong>
                    <Badge variant="secondary">
                        {confidenceLabels[apartment.confidence]}
                    </Badge>
                </>
            )
        case "reviewAdjustment":
            return (
                <>
                    <strong>
                        {apartment.reviewAdjustment == null
                            ? "No review adjustment"
                            : `${apartment.reviewAdjustment > 0 ? "+" : ""}${apartment.reviewAdjustment}`}
                    </strong>
                    <span>Layout, building, street, value after seeing it</span>
                </>
            )
        case "finalDecision":
            return (
                <>
                    {apartment.finalDecisionScore == null ? (
                        <>
                            <strong>Using Search Fit</strong>
                            <span>No post-tour review yet</span>
                        </>
                    ) : (
                        <>
                            <div className="flex flex-wrap items-center gap-2">
                                <strong>
                                    {formatScore(apartment.finalDecisionScore)}
                                </strong>
                                <Badge variant="secondary">
                                    {confidenceLabels[apartment.confidence]}
                                </Badge>
                            </div>
                            <span>{`Search Fit ${formatScore(apartment.searchFitScore)}${apartment.reviewAdjustment != null ? ` + Review ${apartment.reviewAdjustment > 0 ? "+" : ""}${apartment.reviewAdjustment}` : ""}`}</span>
                        </>
                    )}
                </>
            )
        case "locationFit":
            return (
                <>
                    <strong>{formatScore(apartment.locationFit, 50)}</strong>
                    <span>
                        Commute {apartment.computed.commutePoints}, Subway{" "}
                        {apartment.computed.subwayPoints}, Essentials{" "}
                        {apartment.computed.essentialsPoints}
                    </span>
                </>
            )
        case "apartmentSpecFit":
            return (
                <>
                    <strong>
                        {formatScore(apartment.apartmentSpecFit, 50)}
                    </strong>
                    <span>{`${formatFeatureValue(apartment.elevator)} elevator · ${formatLaundryValue(apartment.laundry)} laundry · ${formatFeatureValue(apartment.dishwasher)} dishwasher`}</span>
                </>
            )
        case "commuteScenario": {
            if (!commuteScenario) {
                return (
                    <span className="text-sm text-muted-foreground">
                        Not configured
                    </span>
                )
            }
            const { destination, hour, minute } = commuteScenario
            if (!destination || !hour) {
                return (
                    <span className="text-sm text-muted-foreground">
                        Not configured
                    </span>
                )
            }
            return (
                <>
                    <strong>{destination}</strong>
                    <span>Arrive {formatTime(hour, minute)}</span>
                </>
            )
        }
        case "commute":
            return (
                <>
                    <strong>
                        {formatMinutes(apartment.computed.commuteMinutes)}
                    </strong>
                    <span>
                        {apartment.computed.commutePoints} / 20 commute points
                    </span>
                </>
            )
        case "subway":
            return (
                <>
                    <strong>
                        {formatMinutes(apartment.computed.nearestSubwayMinutes)}
                    </strong>
                    <span>
                        {apartment.computed.withinTenMinSubway
                            ? "Within 10-minute threshold"
                            : "Outside 10-minute threshold"}{" "}
                        · {apartment.computed.nearbyLinesCount} nearby lines
                    </span>
                </>
            )
        case "essentials":
            return (
                <>
                    <strong>
                        Grocery{" "}
                        {formatMinutes(
                            apartment.computed.nearestGroceryMinutes
                        )}{" "}
                        · Pharmacy{" "}
                        {formatMinutes(
                            apartment.computed.nearestPharmacyMinutes
                        )}
                    </strong>
                    <span>
                        {apartment.computed.essentialsPoints} / 15 points ·{" "}
                        {apartment.computed.essentialsNearbyCount} nearby
                        options
                    </span>
                </>
            )
        case "mustHaveStatus":
            return (
                <>
                    <Badge variant="secondary">
                        {mustHaveLabels[apartment.mustHaveState]}
                    </Badge>
                    <span>
                        {apartment.mustHaveState === "fails"
                            ? "Visible by default as a strong warning."
                            : "Included in the default board."}
                    </span>
                </>
            )
        case "keyFeatures":
            return (
                <>
                    <strong>{`${formatFeatureValue(apartment.elevator)} elevator · ${formatLaundryValue(apartment.laundry)}`}</strong>
                    <span>{`${formatFeatureValue(apartment.dishwasher)} dishwasher · ${formatFeatureValue(apartment.doorman)} doorman · ${formatFeatureValue(apartment.liveInSuper)} live-in super`}</span>
                </>
            )
        case "tags":
            return apartment.positiveTags.length > 0 ? (
                <TagList values={apartment.positiveTags} tone="positive" />
            ) : (
                <span className="text-sm text-muted-foreground">
                    No positive tags yet.
                </span>
            )
        case "warnings":
            return apartment.warningTags.length > 0 ? (
                <TagList values={apartment.warningTags} tone="warning" />
            ) : (
                <span className="text-sm text-muted-foreground">
                    No warnings recorded.
                </span>
            )
        case "shortNote":
            return <span>{apartment.shortNote || "No short note yet."}</span>
        default:
            return null
    }
}
