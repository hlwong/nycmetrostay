import type { Apartment } from "../../types"
import {
    confidenceLabels,
    formatBedsBaths,
    formatCount,
    formatCurrency,
    formatFeatureValue,
    formatLaundryValue,
    formatMinutes,
    formatPricePerSqft,
    formatScore,
    formatTime,
    formatTimestamp,
    mustHaveLabels,
    workflowLabels,
} from "../../workbench"
import { TagList } from "../ApartmentDrawer"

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
            <p className="context-hint">
                Current preference: {selectedPoiRadiusMiles.toFixed(1)} mi.
                Refresh to load context.
            </p>
        )
    }
    if (cachedRadius !== selectedPoiRadiusMiles) {
        return (
            <p className="context-hint">
                Current preference: {selectedPoiRadiusMiles.toFixed(1)} mi.
                Context is still based on the last {cachedRadius.toFixed(1)} mi
                refresh. Refresh to update.
            </p>
        )
    }
    return (
        <p className="context-hint">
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
                        {apartment.sourceName
                            ? `${apartment.sourceName}${apartment.sourceListingId ? ` · ${apartment.sourceListingId}` : ""}`
                            : "Manual entry"}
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
                    <span
                        className={`status-pill status-${apartment.workflowStatus}`}
                    >
                        {workflowLabels[apartment.workflowStatus]}
                    </span>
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
                    <span
                        className={`confidence-pill confidence-${apartment.confidence}`}
                    >
                        {confidenceLabels[apartment.confidence]}
                    </span>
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
                            <div className="score-with-pill">
                                <strong>
                                    {formatScore(apartment.finalDecisionScore)}
                                </strong>
                                <span
                                    className={`confidence-pill confidence-${apartment.confidence}`}
                                >
                                    {confidenceLabels[apartment.confidence]}
                                </span>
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
                return <span className="empty-copy">Not configured</span>
            }
            const { destination, hour, minute } = commuteScenario
            if (!destination || !hour) {
                return <span className="empty-copy">Not configured</span>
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
                    <span
                        className={`must-have-pill must-have-${apartment.mustHaveState}`}
                    >
                        {mustHaveLabels[apartment.mustHaveState]}
                    </span>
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
                <span className="empty-copy">No positive tags yet.</span>
            )
        case "warnings":
            return apartment.warningTags.length > 0 ? (
                <TagList values={apartment.warningTags} tone="warning" />
            ) : (
                <span className="empty-copy">No warnings recorded.</span>
            )
        case "shortNote":
            return <span>{apartment.shortNote || "No short note yet."}</span>
        default:
            return null
    }
}
