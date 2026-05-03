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

function formatPoiDistance(distanceM: number): string {
    if (!Number.isFinite(distanceM) || distanceM <= 0) {
        return "Distance unknown"
    }
    return `${Math.round(distanceM)} m away`
}

function formatOriginLabel(origin: DrawerOrigin): string {
    return origin === "map" ? "Selected from map" : "Selected from results"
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
            <aside className="property-sheet">
                <div className="empty-state workspace-empty-sheet">
                    Select an apartment from the results pane or the map to open
                    its property sheet.
                </div>
            </aside>
        )
    }

    const canOpenApartmentMap = canOpenGoogleMapsForApartment(apartment)
    const canOpenCommuteMap = canOpenCommuteInGoogleMaps(apartment, preferences)

    return (
        <aside className="property-sheet">
            <div className="panel-heading">
                <div>
                    <p className="eyebrow">Property Sheet</p>
                    <h2>{apartment.addressInput}</h2>
                    <p className="helper-copy">
                        Selected apartment stays docked while you compare,
                        refresh, and inspect details.
                    </p>
                </div>
                <button
                    className="ghost-button"
                    type="button"
                    onClick={onClose}
                >
                    Close
                </button>
            </div>

            <div className="sheet-summary-bar">
                <span
                    className={`status-pill status-${apartment.workflowStatus}`}
                >
                    {workflowLabels[apartment.workflowStatus]}
                </span>
                <span className="confidence-note">
                    {confidenceLabels[apartment.confidence]}
                </span>
                <span className="sheet-origin-pill">
                    {formatOriginLabel(origin)}
                </span>
            </div>

            <div className="inline-actions">
                <button
                    className="secondary-button"
                    type="button"
                    onClick={() => onEdit(apartment.id)}
                >
                    Edit details
                </button>
                <button
                    className="secondary-button"
                    type="button"
                    onClick={() => onOpenReview(apartment.id)}
                >
                    Review
                </button>
                <button
                    className="secondary-button"
                    type="button"
                    onClick={() => onRefresh(apartment.id)}
                >
                    {origin === "map"
                        ? "Refresh map data"
                        : "Refresh apartment"}
                </button>
                <button
                    className={`compare-toggle${compareApartmentIds.includes(apartment.id) ? " compare-toggle-active" : ""}`}
                    type="button"
                    aria-pressed={compareApartmentIds.includes(apartment.id)}
                    onClick={() => onToggleCompare(apartment.id)}
                >
                    {compareApartmentIds.includes(apartment.id)
                        ? "In compare set"
                        : "Add to compare"}
                </button>
            </div>

            <section className="sheet-section">
                <h3>Overview</h3>
                <div className="sheet-grid">
                    <div>
                        <span className="context-label">Status</span>
                        <strong>
                            {workflowLabels[apartment.workflowStatus]}
                        </strong>
                    </div>
                    <div>
                        <span className="context-label">Confidence</span>
                        <strong>
                            {confidenceLabels[apartment.confidence]}
                        </strong>
                    </div>
                    <div>
                        <span className="context-label">Rent</span>
                        <strong>{formatCurrency(apartment.rent)}</strong>
                    </div>
                    <div>
                        <span className="context-label">Beds/Baths</span>
                        <strong>{`${formatCount(apartment.bedrooms, "bd")} / ${formatCount(apartment.bathrooms, "ba")}`}</strong>
                    </div>
                </div>
            </section>

            <section className="sheet-section">
                <h3>Decision</h3>
                <div className="sheet-grid">
                    <div>
                        <span className="context-label">Search fit</span>
                        <strong>{formatScore(apartment.searchFitScore)}</strong>
                    </div>
                    <div>
                        <span className="context-label">Final decision</span>
                        <strong>
                            {formatScore(apartment.finalDecisionScore)}
                        </strong>
                    </div>
                    <div>
                        <span className="context-label">Commute</span>
                        <strong>
                            {formatMinutes(apartment.computed.commuteMinutes)}
                        </strong>
                    </div>
                    <div>
                        <span className="context-label">Subway access</span>
                        <strong>
                            {formatMinutes(
                                apartment.computed.nearestSubwayMinutes
                            )}
                        </strong>
                    </div>
                </div>
            </section>

            <section className="sheet-section">
                <h3>Location</h3>
                <div className="sheet-grid">
                    <div>
                        <span className="context-label">Map status</span>
                        <strong>
                            {hasRenderableApartmentCoordinates(apartment)
                                ? "Visible on map"
                                : "Pending coordinates"}
                        </strong>
                    </div>
                    <div>
                        <span className="context-label">Listing source</span>
                        <strong>
                            {formatListingSource(
                                apartment.sourceName,
                                apartment.sourceListingId
                            )}
                        </strong>
                    </div>
                    <div>
                        <span className="context-label">Last geocode</span>
                        <strong>{formatTimestamp(apartment.geocodedAt)}</strong>
                    </div>
                    <div>
                        <span className="context-label">POI context</span>
                        <strong>
                            {mapApartment == null
                                ? "No backend map snapshot"
                                : `${mapApartment.poiPoints.length} nearby places`}
                        </strong>
                    </div>
                </div>
                <div className="inline-actions">
                    <button
                        className="secondary-button"
                        type="button"
                        onClick={() => onOpenApartmentGoogleMaps(apartment.id)}
                        disabled={!canOpenApartmentMap}
                    >
                        Open in Google Maps
                    </button>
                    <button
                        className="secondary-button"
                        type="button"
                        onClick={() => onOpenCommuteGoogleMaps(apartment.id)}
                        disabled={!canOpenCommuteMap}
                    >
                        Open commute in Google Maps
                    </button>
                </div>
                {mapApartment != null ? (
                    <table className="poi-table">
                        <thead>
                            <tr>
                                <th>Place</th>
                                <th>Type</th>
                                <th>Distance</th>
                                <th>Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {mapApartment.poiPoints.map(point => (
                                <tr key={point.id}>
                                    <td>{point.name}</td>
                                    <td>{point.type}</td>
                                    <td>
                                        {formatPoiDistance(point.distanceM)}
                                    </td>
                                    <td>
                                        <div className="inline-actions inline-actions-compact">
                                            <button
                                                className="ghost-button"
                                                type="button"
                                                onClick={() => onShowPoi(point)}
                                            >
                                                Show on map
                                            </button>
                                            <button
                                                className="ghost-button"
                                                type="button"
                                                onClick={() =>
                                                    onOpenPoiGoogleMaps(point)
                                                }
                                                disabled={
                                                    !canOpenPoiInGoogleMaps(
                                                        point
                                                    )
                                                }
                                            >
                                                Open in Google Maps
                                            </button>
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                ) : (
                    <div className="sheet-callout">
                        <strong>Map context pending</strong>
                        <p className="helper-copy">
                            Nearby places will appear here once the backend has
                            a current map snapshot for this apartment.
                        </p>
                    </div>
                )}
            </section>

            <section className="sheet-section">
                <h3>Home details</h3>
                <div className="sheet-grid">
                    <div>
                        <span className="context-label">Square feet</span>
                        <strong>
                            {formatCount(apartment.squareFeet, "sq ft")}
                        </strong>
                    </div>
                    <div>
                        <span className="context-label">Elevator</span>
                        <strong>
                            {formatFeatureValue(apartment.elevator)}
                        </strong>
                    </div>
                    <div>
                        <span className="context-label">Laundry</span>
                        <strong>{formatLaundryValue(apartment.laundry)}</strong>
                    </div>
                    <div>
                        <span className="context-label">Dishwasher</span>
                        <strong>
                            {formatFeatureValue(apartment.dishwasher)}
                        </strong>
                    </div>
                </div>
            </section>

            <section className="sheet-section">
                <h3>Notes and review</h3>
                <div className="sheet-copy">
                    <p>{apartment.shortNote || "No short note yet."}</p>
                    <p>{apartment.detailedNote || "No detailed note yet."}</p>
                </div>
            </section>

            <section className="sheet-section">
                <h3>Data provenance</h3>
                <div className="sheet-grid">
                    <div>
                        <span className="context-label">Vendor refresh</span>
                        <strong>
                            {formatTimestamp(apartment.vendorRefreshedAt)}
                        </strong>
                    </div>
                    <div>
                        <span className="context-label">Commute refresh</span>
                        <strong>
                            {formatTimestamp(apartment.commuteRefreshedAt)}
                        </strong>
                    </div>
                    <div>
                        <span className="context-label">POI refresh</span>
                        <strong>
                            {formatTimestamp(apartment.poiRefreshedAt)}
                        </strong>
                    </div>
                    <div>
                        <span className="context-label">Reviewed</span>
                        <strong>{formatTimestamp(apartment.reviewedAt)}</strong>
                    </div>
                </div>
            </section>
        </aside>
    )
}
