import { hasRenderableApartmentCoordinates } from "../../map/map-shell-contract"
import type { Apartment } from "../../types"
import {
    confidenceLabels,
    formatBedsBaths,
    formatCurrency,
    formatMinutes,
    getBestAvailableLabel,
    getBestAvailableScore,
    workflowLabels
} from "../../workbench"

export function ResultsPane({
    apartments,
    compareApartmentIds,
    focusedApartmentId,
    onCompareSelected,
    onFocusApartment,
    onRefreshApartment,
    onToggleCompare
}: {
    apartments: Apartment[]
    compareApartmentIds: number[]
    focusedApartmentId: number | null
    onCompareSelected: () => void
    onFocusApartment: (apartmentId: number, surface: string) => void
    onRefreshApartment: (apartmentId: number) => void
    onToggleCompare: (apartmentId: number) => void
}) {
    return (
        <aside className="results-pane">
            <div className="panel-heading">
                <div>
                    <p className="eyebrow">Results</p>
                    <h2>Browse apartments</h2>
                    <p className="helper-copy">
                        Inventory-first rows keep rent, fit, and uncertainty
                        obvious at a glance.
                    </p>
                </div>
            </div>

            <div className="results-actions">
                <span className="helper-copy">
                    {apartments.length} apartment
                    {apartments.length === 1 ? "" : "s"} in this shell
                </span>
                <button
                    className="secondary-button"
                    type="button"
                    onClick={onCompareSelected}
                    disabled={compareApartmentIds.length < 2}
                >
                    Compare selected ({compareApartmentIds.length})
                </button>
            </div>

            <section className="results-list" aria-label="Apartment results">
                {apartments.map(apartment => {
                    const missingCoordinates =
                        !hasRenderableApartmentCoordinates(apartment)
                    const bestScore = getBestAvailableScore(apartment)
                    const subwayMinutes = formatMinutes(
                        apartment.computed.nearestSubwayMinutes
                    )

                    return (
                        <article
                            key={apartment.id}
                            className={`result-row${focusedApartmentId === apartment.id ? " result-row-focused" : ""}`}
                        >
                            <div className="result-row-actions">
                                <button
                                    className={`compare-toggle${compareApartmentIds.includes(apartment.id) ? " compare-toggle-active" : ""}`}
                                    type="button"
                                    aria-pressed={compareApartmentIds.includes(
                                        apartment.id
                                    )}
                                    onClick={() =>
                                        onToggleCompare(apartment.id)
                                    }
                                >
                                    Compare
                                </button>
                                <button
                                    className="ghost-button"
                                    type="button"
                                    onClick={() =>
                                        onRefreshApartment(apartment.id)
                                    }
                                >
                                    Refresh
                                </button>
                            </div>

                            <button
                                className="result-row-main"
                                type="button"
                                onClick={() =>
                                    onFocusApartment(
                                        apartment.id,
                                        "results_row"
                                    )
                                }
                            >
                                <div className="result-row-topline">
                                    <span
                                        className={`status-pill status-${apartment.workflowStatus}`}
                                    >
                                        {
                                            workflowLabels[
                                                apartment.workflowStatus
                                            ]
                                        }
                                    </span>
                                    <span className="confidence-note">
                                        {confidenceLabels[apartment.confidence]}
                                    </span>
                                    <span
                                        className={`result-map-state${missingCoordinates ? " result-map-state-pending" : ""}`}
                                    >
                                        {missingCoordinates
                                            ? "Map pending"
                                            : "On map"}
                                    </span>
                                </div>

                                <div className="result-row-head">
                                    <div className="result-address-block">
                                        <strong>
                                            {apartment.addressInput}
                                        </strong>
                                        <span className="result-address-caption">
                                            {missingCoordinates
                                                ? "Waiting on coordinates"
                                                : "Pinned in the live workspace"}
                                        </span>
                                    </div>
                                    <strong className="result-rent">
                                        {formatCurrency(apartment.rent)}
                                    </strong>
                                </div>
                                <div className="result-primary-metrics">
                                    <span>{formatBedsBaths(apartment)}</span>
                                    <span>
                                        {formatMinutes(
                                            apartment.computed.commuteMinutes
                                        )}
                                    </span>
                                    <span>
                                        {subwayMinutes === "Unknown"
                                            ? "Subway unknown"
                                            : `${subwayMinutes} to subway`}
                                    </span>
                                </div>
                                <div className="result-secondary-metrics">
                                    <span className="result-score-label">
                                        {getBestAvailableLabel(apartment)}
                                    </span>
                                    <strong className="result-score-value">
                                        {bestScore < 0
                                            ? "Not available"
                                            : bestScore}
                                    </strong>
                                </div>
                            </button>
                        </article>
                    )
                })}
            </section>
        </aside>
    )
}
