import type { DataSource } from "../api"
import type { Apartment, DrawerMode } from "../types"

interface MapTabProps {
    apartments: Apartment[]
    dataSource: DataSource
    loading: boolean
    onOpenDrawer: (mode: DrawerMode, apartmentId?: number) => void
    onCloseDrawer: () => void
}

function MapTab({
    apartments,
    dataSource,
    loading,
    onOpenDrawer,
    onCloseDrawer
}: MapTabProps) {
    const firstApartment = apartments[0] ?? null

    return (
        <section className="map-panel" aria-label="Map view placeholder">
            <div className="top-strip-card map-placeholder-card">
                <span className="card-label">Map view</span>
                <strong>Leaflet surface coming next</strong>
                <span>
                    {loading
                        ? "Loading apartments for the future map view…"
                        : `${apartments.length} apartments ready for map rendering.`}
                </span>
                <span>
                    Source mode:{" "}
                    {dataSource === "api"
                        ? "backend-connected"
                        : "frontend fallback dataset"}
                </span>
                <span>
                    The shell, drawer, and tab navigation are ready for the
                    interactive map implementation.
                </span>
                <div className="map-placeholder-actions">
                    <button
                        className="secondary-button"
                        type="button"
                        disabled={firstApartment == null}
                        onClick={() =>
                            firstApartment
                                ? onOpenDrawer("edit", firstApartment.id)
                                : undefined
                        }
                    >
                        Open first apartment
                    </button>
                    <button
                        className="secondary-button"
                        type="button"
                        onClick={onCloseDrawer}
                    >
                        Dismiss drawer
                    </button>
                </div>
            </div>

            <div className="map-placeholder-surface" aria-hidden="true">
                <div className="map-placeholder-grid" />
                <div className="map-placeholder-label">
                    Map canvas reserved for Change C
                </div>
            </div>
        </section>
    )
}

export default MapTab
