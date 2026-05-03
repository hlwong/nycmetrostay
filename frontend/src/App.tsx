import { useEffect, useState } from "react"
import type { DataSource } from "./api"
import { installOperationalTelemetryCapture } from "./api"
import ApartmentDrawer from "./components/ApartmentDrawer"
import {
    formatContextRadiusSummary,
    renderContextFreshness
} from "./components/comparison/CellRenderers"
import ComparisonRow from "./components/comparison/ComparisonRow"
import MapTab from "./components/MapTab"
import { PreferencesPanel } from "./components/PreferencesPanel"
import { defaultVisibleRows } from "./data"
import { useApartments } from "./hooks/useApartments"
import { useAppState } from "./hooks/useAppState"
import { useDrawer } from "./hooks/useDrawer"
import { useFilters } from "./hooks/useFilters"
import { usePreferences } from "./hooks/usePreferences"
import type {
    Apartment,
    ApartmentDraft,
    DrawerOrigin,
    DrawerProvenance,
    FiltersState,
    Preferences,
    RefreshDomain
} from "./types"
import type { SortDimension } from "./workbench"
import {
    confidenceLabels,
    formatMinutes,
    formatScore,
    formatTimestamp,
    getBestAvailableLabel,
    getBestAvailableScore,
    refreshDomainLabels,
    sortLabels,
    workflowFilterLabels,
    workflowLabels
} from "./workbench"

// Scoring-critical POI categories that directly affect Location Fit.
// All other categories (bodega, shopping, parks, etc.) are context-only and should be visually muted.
const scoringCategories = new Set(["grocery", "pharmacy"])

const _defaultFilters: FiltersState = {
    showRejected: false,
    hideMustHaveFailures: false,
    workflowFilter: "all"
}

interface AppProps {
    initialApartments?: Apartment[]
    initialSource?: DataSource
}

function App({ initialApartments, initialSource }: AppProps) {
    const { flashMessage, errorState, setFlashMessage, setErrorState } =
        useAppState()

    const {
        apartments,
        dataSource,
        sourceState,
        setApartments,
        setDataSource,
        loading,
        saving,
        setSaving,
        refreshDomains,
        handleSaveApartment: handleSaveApartmentHook,
        handleRefresh: handleRefreshHook,
        handleRefreshVisible: handleRefreshVisibleHook
    } = useApartments({
        initialApartments,
        initialSource,
        setFlashMessage,
        setErrorState
    })

    const {
        filters,
        sortDimension,
        setSortDimension,
        selectedIds,
        sortedAndFilteredApartments,
        selectedVisibleIds,
        selectedCount,
        updateFilter,
        toggleRefreshDomain,
        toggleSelectedApartment,
        toggleSelectVisible
    } = useFilters(apartments)

    const {
        drawerOpen,
        drawerMode,
        activeDrawerApartment,
        openDrawer,
        closeDrawer
    } = useDrawer(apartments)

    const { preferences, handleSavePreferences: handleSavePreferencesHook } =
        usePreferences()

    useEffect(() => {
        return installOperationalTelemetryCapture()
    }, [])

    const [activeTab, setActiveTab] = useState<"board" | "map">("board")
    const [drawerOrigin, setDrawerOrigin] = useState<DrawerOrigin>("board")

    const drawerProvenance: DrawerProvenance = {
        origin: drawerOrigin,
        sourceState
    }

    function openDrawerFromOrigin(
        mode: "add" | "edit" | "review",
        apartmentId?: number,
        origin: DrawerOrigin = "board"
    ) {
        setDrawerOrigin(origin)
        openDrawer(mode, apartmentId)
    }

    // Wire hooks together for App-specific handlers
    async function handleSaveApartment(draft: ApartmentDraft, isNew: boolean) {
        setSaving(true)
        await handleSaveApartmentHook(draft, isNew, closeDrawer)
        setSaving(false)
    }

    async function handleRefresh(apartmentIds: number[]) {
        await handleRefreshHook(apartmentIds, refreshDomains)
    }

    async function handleRefreshVisible() {
        await handleRefreshVisibleHook(sortedAndFilteredApartments)
    }

    async function handleSavePreferencesWrapper(nextPreferences: Preferences) {
        await handleSavePreferencesHook(
            nextPreferences,
            setDataSource,
            setApartments,
            setFlashMessage
        )
    }

    return (
        <div className="app-shell">
            <header className="page-header">
                <div>
                    <p className="eyebrow">Desktop Comparison Workbench</p>
                    <h1>Apartment board</h1>
                    <p className="page-copy">
                        Dense side-by-side triage with best-available-score
                        sorting, rejected apartments hidden by default, and
                        softer POI context collapsed until you need it.
                    </p>
                </div>

                <div className="header-actions">
                    <button
                        className="primary-button"
                        type="button"
                        onClick={() => openDrawerFromOrigin("add")}
                    >
                        Add apartment
                    </button>
                    <button
                        className="secondary-button"
                        type="button"
                        onClick={() => handleRefresh(selectedIds)}
                        disabled={selectedCount === 0}
                    >
                        Refresh selected ({selectedCount})
                    </button>
                </div>

                <div className="tab-bar" role="tablist" aria-label="Views">
                    <button
                        className="tab-button"
                        aria-selected={activeTab === "board"}
                        role="tab"
                        type="button"
                        onClick={() => setActiveTab("board")}
                    >
                        Board
                    </button>
                    <button
                        className="tab-button"
                        aria-selected={activeTab === "map"}
                        role="tab"
                        type="button"
                        onClick={() => setActiveTab("map")}
                    >
                        Map
                    </button>
                </div>
            </header>

            <section
                className="tab-panel"
                data-tab="board"
                hidden={activeTab !== "board"}
                aria-hidden={activeTab !== "board"}
            >
                <section className="top-strip">
                    <div className="top-strip-card">
                        <span className="card-label">Default sort</span>
                        <strong>Best Available Score</strong>
                        <span>
                            Final Decision Score, otherwise Search Fit Score
                        </span>
                        <span>
                            Tie-breakers: lower rent, then shorter commute
                        </span>
                    </div>

                    <div className="top-strip-card">
                        <span className="card-label">Source mode</span>
                        <strong>
                            {dataSource === "api"
                                ? "Backend-connected"
                                : "Frontend fallback dataset"}
                        </strong>
                        <span>
                            {dataSource === "api"
                                ? "Using live API responses."
                                : "Using local demo-backed state until backend endpoints exist."}
                        </span>
                    </div>

                    <div className="top-strip-card">
                        <span className="card-label">Visible apartments</span>
                        <strong>{sortedAndFilteredApartments.length}</strong>
                        <span>{apartments.length} loaded total</span>
                        <span>{selectedCount} selected for batch refresh</span>
                    </div>
                </section>

                <section
                    className="getting-started-panel"
                    aria-label="Getting started"
                >
                    <div>
                        <p className="group-title">Getting started</p>
                        <h2>Use the board with live providers</h2>
                        <p className="page-copy getting-started-copy">
                            Add an address first, then refresh only the domains
                            you care about. The app stays usable without API
                            keys, but commute, walking routes, and listing
                            enrichment improve once provider keys are
                            configured.
                        </p>
                    </div>

                    <ol className="getting-started-list">
                        <li>
                            Add `GEOAPIFY_API_KEY`, `GOOGLE_MAPS_API_KEY`,
                            `OPENROUTESERVICE_API_KEY`, and `RENTCAST_API_KEY`
                            in `.env` when available.
                        </li>
                        <li>
                            Start the stack with `docker-compose up --build` or
                            run the backend and frontend locally.
                        </li>
                        <li>
                            Add apartments by address, then use single or batch
                            refresh to pull in geocoding, commute, subway, and
                            POI data.
                        </li>
                        <li>
                            Open the drawer to review imported listing details
                            before applying them to the working apartment
                            record.
                        </li>
                    </ol>

                    <p className="helper-copy">
                        Full setup instructions live in the repo `README.md`.
                    </p>
                </section>

                <section
                    className="controls-panel"
                    aria-label="Workbench controls"
                >
                    <div className="control-group">
                        <span className="group-title">Filters</span>
                        <label>
                            <input
                                aria-label="Filter: Show rejected"
                                type="checkbox"
                                checked={filters.showRejected}
                                onChange={event =>
                                    updateFilter(
                                        "showRejected",
                                        event.target.checked
                                    )
                                }
                            />
                            Show rejected
                        </label>
                        <label>
                            <input
                                aria-label="Filter: Hide must-have failures"
                                type="checkbox"
                                checked={filters.hideMustHaveFailures}
                                onChange={event =>
                                    updateFilter(
                                        "hideMustHaveFailures",
                                        event.target.checked
                                    )
                                }
                            />
                            Hide must-have failures
                        </label>
                    </div>

                    <div className="control-group">
                        <span className="group-title">Workflow filter</span>
                        {(
                            Object.entries(workflowFilterLabels) as [
                                keyof typeof workflowFilterLabels,
                                string
                            ][]
                        ).map(([value, label]) => (
                            <label key={value}>
                                <input
                                    aria-label={`Workflow filter: ${label}`}
                                    checked={filters.workflowFilter === value}
                                    name="workflow-filter"
                                    onChange={() =>
                                        updateFilter("workflowFilter", value)
                                    }
                                    type="radio"
                                />
                                {label}
                            </label>
                        ))}
                    </div>

                    <div className="control-group">
                        <span className="group-title">Sort by</span>
                        <select
                            aria-label="Sort dimension"
                            value={sortDimension}
                            onChange={event =>
                                setSortDimension(
                                    event.target.value as SortDimension
                                )
                            }
                        >
                            {Object.entries(sortLabels).map(([key, label]) => (
                                <option key={key} value={key}>
                                    {label}
                                </option>
                            ))}
                        </select>
                    </div>

                    <div className="control-group">
                        <span className="group-title">Refresh domains</span>
                        {(
                            [
                                "vendor",
                                "geocode",
                                "commute",
                                "subway",
                                "poi"
                            ] as RefreshDomain[]
                        ).map(domain => (
                            <label key={domain}>
                                <input
                                    type="checkbox"
                                    checked={refreshDomains.includes(domain)}
                                    onChange={() => toggleRefreshDomain(domain)}
                                />
                                {refreshDomainLabels[domain]}
                            </label>
                        ))}
                    </div>

                    <div className="control-group compact-group">
                        <span className="group-title">Selection</span>
                        <button
                            className="secondary-button"
                            type="button"
                            onClick={toggleSelectVisible}
                        >
                            {selectedVisibleIds.length ===
                                sortedAndFilteredApartments.length &&
                            sortedAndFilteredApartments.length > 0
                                ? "Clear visible selection"
                                : "Select visible"}
                        </button>
                        <button
                            className="secondary-button"
                            type="button"
                            onClick={handleRefreshVisible}
                            disabled={sortedAndFilteredApartments.length === 0}
                        >
                            Refresh all visible (
                            {sortedAndFilteredApartments.length})
                        </button>
                        <span className="helper-copy">
                            Default rows: {defaultVisibleRows.length} visible.
                        </span>
                    </div>

                    <PreferencesPanel
                        preferences={preferences}
                        onSave={handleSavePreferencesWrapper}
                    />
                </section>

                {flashMessage ? (
                    <button
                        type="button"
                        className="flash-banner"
                        onClick={() => setFlashMessage("")}
                    >
                        {flashMessage}
                    </button>
                ) : null}
                {errorState && (
                    <div
                        className="flash-banner flash-banner-error"
                        role="status"
                        aria-live="polite"
                        onKeyDown={e => {
                            if (e.key === "Escape") {
                                setErrorState(null)
                            }
                        }}
                        tabIndex={-1}
                    >
                        <span>{errorState.message}</span>
                        <button
                            className="secondary-button"
                            type="button"
                            onClick={e => {
                                e.stopPropagation()
                                errorState.retry?.()
                            }}
                        >
                            Retry
                        </button>
                    </div>
                )}

                <main className="board-shell">
                    {loading ? (
                        <div className="empty-state">
                            Loading comparison board…
                        </div>
                    ) : null}
                    {!loading && sortedAndFilteredApartments.length === 0 ? (
                        <div className="empty-state">
                            No apartments match the current filters.
                        </div>
                    ) : null}

                    {!loading && sortedAndFilteredApartments.length > 0 ? (
                        <div
                            className="board-grid"
                            style={{
                                gridTemplateColumns: `240px repeat(${sortedAndFilteredApartments.length}, minmax(300px, 1fr))`
                            }}
                        >
                            <div className="row-label header-cell">
                                <span className="eyebrow">Comparison rows</span>
                                <strong>Default board</strong>
                                <span>
                                    Search fit, review state, must-have
                                    visibility, and core location facts stay
                                    pinned.
                                </span>
                            </div>

                            {sortedAndFilteredApartments.map(
                                (apartment, index) => (
                                    <div
                                        className="apartment-header"
                                        key={apartment.id}
                                        data-testid={`apartment-column-${apartment.id}`}
                                    >
                                        <div className="header-topline">
                                            <label className="select-pill">
                                                <input
                                                    aria-label={`Select apartment ${apartment.addressInput}`}
                                                    type="checkbox"
                                                    checked={selectedIds.includes(
                                                        apartment.id
                                                    )}
                                                    onChange={() =>
                                                        toggleSelectedApartment(
                                                            apartment.id
                                                        )
                                                    }
                                                />
                                                Select
                                            </label>
                                            <span
                                                className={`status-pill status-${apartment.workflowStatus}`}
                                            >
                                                {
                                                    workflowLabels[
                                                        apartment.workflowStatus
                                                    ]
                                                }
                                            </span>
                                        </div>

                                        <div>
                                            <span className="column-index">
                                                #{index + 1}
                                            </span>
                                            <h2>{apartment.addressInput}</h2>
                                            <div className="score-stack">
                                                <span className="best-score-label">
                                                    {getBestAvailableLabel(
                                                        apartment
                                                    )}
                                                </span>
                                                <strong>
                                                    {formatScore(
                                                        getBestAvailableScore(
                                                            apartment
                                                        )
                                                    )}
                                                </strong>
                                                <span
                                                    className={`confidence-pill confidence-${apartment.confidence}`}
                                                >
                                                    {
                                                        confidenceLabels[
                                                            apartment.confidence
                                                        ]
                                                    }
                                                </span>
                                            </div>
                                        </div>

                                        <div className="column-actions">
                                            <button
                                                className="secondary-button"
                                                type="button"
                                                onClick={() =>
                                                    handleRefresh([
                                                        apartment.id
                                                    ])
                                                }
                                            >
                                                Refresh
                                            </button>
                                            <button
                                                className="secondary-button"
                                                type="button"
                                                onClick={() =>
                                                    openDrawerFromOrigin(
                                                        "edit",
                                                        apartment.id
                                                    )
                                                }
                                            >
                                                Edit
                                            </button>
                                            <button
                                                className="secondary-button"
                                                type="button"
                                                onClick={() =>
                                                    openDrawerFromOrigin(
                                                        "review",
                                                        apartment.id
                                                    )
                                                }
                                            >
                                                Review
                                            </button>
                                        </div>

                                        <div className="refresh-meta">
                                            Last refresh:{" "}
                                            {formatTimestamp(
                                                apartment.commuteRefreshedAt ??
                                                    apartment.vendorRefreshedAt
                                            )}
                                        </div>
                                    </div>
                                )
                            )}

                            {defaultVisibleRows.map(rowId => (
                                <ComparisonRow
                                    apartmentColumns={
                                        sortedAndFilteredApartments
                                    }
                                    key={rowId}
                                    selectedPoiRadiusMiles={
                                        preferences.poiRadiusMiles
                                    }
                                    commuteScenario={{
                                        destination:
                                            preferences.commuteDestination,
                                        hour: preferences.commuteArriveByHour,
                                        minute: preferences.commuteArriveByMinute
                                    }}
                                    rowId={rowId}
                                />
                            ))}

                            <div className="row-label footer-label">
                                <strong>Softer POI context</strong>
                                <span>
                                    Collapsed by default to keep ranking signals
                                    dense.
                                </span>
                            </div>
                            {sortedAndFilteredApartments.map(apartment => (
                                <div
                                    className="cell footer-cell"
                                    key={`poi-${apartment.id}`}
                                >
                                    <details>
                                        <summary>
                                            Open context{" "}
                                            {formatContextRadiusSummary(
                                                apartment.computed.poiContext
                                                    .radiusMiles,
                                                preferences.poiRadiusMiles
                                            )}
                                        </summary>
                                        {renderContextFreshness(
                                            apartment,
                                            preferences.poiRadiusMiles
                                        )}
                                        <div className="poi-grid">
                                            {Object.entries(
                                                apartment.computed.poiContext
                                                    .counts
                                            ).map(([label, count]) => (
                                                <div
                                                    key={label}
                                                    className={`poi-item${scoringCategories.has(label) ? "" : " context-only"}`}
                                                >
                                                    <strong>{label}</strong>
                                                    <span>{count} nearby</span>
                                                    <span>
                                                        Nearest:{" "}
                                                        {formatMinutes(
                                                            apartment.computed
                                                                .poiContext
                                                                .nearestMinutes[
                                                                label
                                                            ] ?? null
                                                        )}
                                                    </span>
                                                </div>
                                            ))}
                                        </div>
                                    </details>
                                </div>
                            ))}
                        </div>
                    ) : null}
                </main>
            </section>

            <section
                className="tab-panel"
                data-tab="map"
                hidden={activeTab !== "map"}
                aria-hidden={activeTab !== "map"}
            >
                <MapTab
                    apartments={apartments}
                    dataSource={dataSource}
                    loading={loading}
                    onOpenDrawer={(mode, apartmentId) =>
                        openDrawerFromOrigin(mode, apartmentId, "map")
                    }
                    onCloseDrawer={closeDrawer}
                    visible={activeTab === "map"}
                    activeApartmentId={activeDrawerApartment?.id ?? null}
                />
            </section>

            {drawerOpen && activeDrawerApartment ? (
                <ApartmentDrawer
                    apartment={activeDrawerApartment}
                    busy={saving}
                    mode={drawerMode}
                    provenance={drawerProvenance}
                    onClose={closeDrawer}
                    onRefresh={apartmentId => handleRefresh([apartmentId])}
                    onSave={handleSaveApartment}
                />
            ) : null}
        </div>
    )
}

export default App
