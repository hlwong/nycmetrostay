import type { Apartment, Preferences } from "../../types"
import ComparisonRow from "../comparison/ComparisonRow"

const compareRows = [
    "status",
    "rent",
    "bedsBaths",
    "searchFit",
    "finalDecision",
    "commute",
    "subway",
    "essentials",
    "keyFeatures",
    "shortNote"
] as const

export function CompareSheet({
    apartments,
    onClose,
    preferences
}: {
    apartments: Apartment[]
    onClose: () => void
    preferences: Preferences
}) {
    return (
        <aside className="property-sheet compare-sheet">
            <div className="panel-heading">
                <div>
                    <p className="eyebrow">Compare Mode</p>
                    <h2>Focused shortlist</h2>
                    <p className="helper-copy">
                        The map stays visible while the right rail swaps to a
                        compact comparison readout.
                    </p>
                </div>
                <button
                    className="secondary-button"
                    type="button"
                    onClick={onClose}
                >
                    Exit compare
                </button>
            </div>

            <div
                className="compare-grid"
                style={{
                    gridTemplateColumns: `180px repeat(${apartments.length}, minmax(180px, 1fr))`
                }}
            >
                <div className="row-label header-cell">
                    <span className="eyebrow">Apartments</span>
                    <strong>{apartments.length} selected</strong>
                </div>
                {apartments.map(apartment => (
                    <div className="cell header-cell" key={apartment.id}>
                        <strong>{apartment.addressInput}</strong>
                    </div>
                ))}
                {compareRows.map(rowId => (
                    <ComparisonRow
                        apartmentColumns={apartments}
                        commuteScenario={{
                            destination: preferences.commuteDestination,
                            hour: preferences.commuteArriveByHour,
                            minute: preferences.commuteArriveByMinute
                        }}
                        key={rowId}
                        rowId={rowId}
                        selectedPoiRadiusMiles={preferences.poiRadiusMiles}
                    />
                ))}
            </div>
        </aside>
    )
}
