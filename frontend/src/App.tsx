import { useEffect, useMemo, useState } from "react"
import { defaultRefreshDomains, defaultVisibleRows } from "./data"
import {
    defaultPreferences,
    loadApartments,
    loadPreferences,
    refreshApartments,
    saveApartment,
    savePreferences,
    type DataSource,
} from "./api"
import type {
    Apartment,
    ApartmentDraft,
    DrawerMode,
    FiltersState,
    Importance,
    Preferences,
    RefreshDomain,
} from "./types"
import ApartmentDrawer, { TagList } from "./components/ApartmentDrawer"
import {
    compareApartments,
    computeFinalDecisionScore,
    computeReviewAdjustment,
    confidenceLabels,
    filterApartments,
    formatBedsBaths,
    formatCount,
    formatCurrency,
    formatPricePerSqft,
    formatFeatureValue,
    formatLaundryValue,
    formatMinutes,
    formatScore,
    formatTime,
    formatTimestamp,
    getBestAvailableLabel,
    getBestAvailableScore,
    getSortComparator,
    joinTagString,
    mustHaveLabels,
    refreshDomainLabels,
    sortLabels,
    splitTagString,
    workflowLabels,
} from "./workbench"
import type { SortDimension } from "./workbench"
import {
    createBlankApartment,
    normalizeApartment,
} from "./apartment-utils"

// Scoring-critical POI categories that directly affect Location Fit.
// All other categories (bodega, shopping, parks, etc.) are context-only and should be visually muted.
const scoringCategories = new Set(["grocery", "pharmacy"])

const defaultFilters: FiltersState = {
    showRejected: false,
    hideMustHaveFailures: false,
    showOnlyShortlisted: false,
    showTouredOnly: false,
}

interface AppProps {
    initialApartments?: Apartment[]
    initialSource?: DataSource
}

function App({ initialApartments, initialSource }: AppProps) {
    const [apartments, setApartments] = useState<Apartment[]>(
        initialApartments ?? []
    )
    const [dataSource, setDataSource] = useState<DataSource>(
        initialSource ?? "demo"
    )
    const [loading, setLoading] = useState<boolean>(initialApartments == null)
    const [filters, setFilters] = useState<FiltersState>(defaultFilters)
    const [sortDimension, setSortDimension] = useState<SortDimension>("score")
    const [selectedIds, setSelectedIds] = useState<number[]>([])
    const [refreshDomains, setRefreshDomains] = useState<RefreshDomain[]>(
        defaultRefreshDomains
    )
    const [preferences, setPreferences] =
        useState<Preferences>(defaultPreferences)
    const [drawerOpen, setDrawerOpen] = useState(false)
    const [drawerMode, setDrawerMode] = useState<DrawerMode>("add")
    const [drawerApartmentId, setDrawerApartmentId] = useState<number | null>(
        null
    )
    const [flashMessage, setFlashMessage] = useState<string>("")
    const [errorState, setErrorState] = useState<{
        message: string
        retry?: () => void
    } | null>(null)
    const [saving, setSaving] = useState(false)

    // Drawer Escape key handler
    useEffect(() => {
        function handleKeyDown(event: KeyboardEvent) {
            if (event.key === "Escape" && drawerOpen) {
                closeDrawer()
            }
        }
        document.addEventListener("keydown", handleKeyDown)
        return () => document.removeEventListener("keydown", handleKeyDown)
    }, [drawerOpen])

    useEffect(() => {
        if (initialApartments != null) {
            return
        }

        let cancelled = false
        setLoading(true)

        loadApartments()
            .then(({ apartments: loadedApartments, source }) => {
                if (cancelled) {
                    return
                }

                setApartments(loadedApartments)
                setDataSource(source)
            })
            .finally(() => {
                if (!cancelled) {
                    setLoading(false)
                }
            })

        loadPreferences().then(({ preferences: loadedPreferences }) => {
            if (!cancelled) {
                setPreferences(loadedPreferences)
            }
        })

        return () => {
            cancelled = true
        }
    }, [initialApartments])

    const sortedAndFilteredApartments = useMemo(() => {
        return filterApartments(
            [...apartments].sort(getSortComparator(sortDimension)),
            filters
        )
    }, [apartments, filters, sortDimension])

    const selectedVisibleIds = selectedIds.filter((id) =>
        sortedAndFilteredApartments.some((apartment) => apartment.id === id)
    )
    const selectedCount = selectedIds.length

    const activeDrawerApartment = useMemo(() => {
        if (!drawerOpen) {
            return null
        }

        if (drawerMode === "add") {
            const nextId =
                apartments.reduce(
                    (max, apartment) => Math.max(max, apartment.id),
                    100
                ) + 1
            return createBlankApartment(nextId)
        }

        return (
            apartments.find(
                (apartment) => apartment.id === drawerApartmentId
            ) ?? null
        )
    }, [apartments, drawerApartmentId, drawerMode, drawerOpen])

    function updateFilter<K extends keyof FiltersState>(
        key: K,
        value: FiltersState[K]
    ) {
        setFilters((current) => ({
            ...current,
            [key]: value,
        }))
    }

    function toggleRefreshDomain(domain: RefreshDomain) {
        setRefreshDomains((current) => {
            if (current.includes(domain)) {
                if (current.length === 1) {
                    return current
                }

                return current.filter((item) => item !== domain)
            }

            return [...current, domain]
        })
    }

    function toggleSelectedApartment(apartmentId: number) {
        setSelectedIds((current) =>
            current.includes(apartmentId)
                ? current.filter((id) => id !== apartmentId)
                : [...current, apartmentId]
        )
    }

    function toggleSelectVisible() {
        if (
            selectedVisibleIds.length === sortedAndFilteredApartments.length &&
            sortedAndFilteredApartments.length > 0
        ) {
            setSelectedIds((current) =>
                current.filter((id) => !selectedVisibleIds.includes(id))
            )
            return
        }

        setSelectedIds((current) =>
            Array.from(
                new Set([
                    ...current,
                    ...sortedAndFilteredApartments.map(
                        (apartment) => apartment.id
                    ),
                ])
            )
        )
    }

    function openDrawer(mode: DrawerMode, apartmentId?: number) {
        setDrawerMode(mode)
        setDrawerApartmentId(apartmentId ?? null)
        setDrawerOpen(true)
    }

    function closeDrawer() {
        setDrawerOpen(false)
        setDrawerApartmentId(null)
    }

    async function handleSaveApartment(draft: ApartmentDraft, isNew: boolean) {
        setSaving(true)

        try {
            const normalized = normalizeApartment(draft)
            const { apartment, source } = await saveApartment(normalized, isNew)
            setErrorState(null)
            setApartments((current) =>
                isNew
                    ? [...current, apartment]
                    : current.map((item) =>
                          item.id === apartment.id ? apartment : item
                      )
            )
            setDataSource(source)
            setFlashMessage(
                isNew
                    ? "Apartment added to the workbench."
                    : "Apartment updated."
            )
            closeDrawer()
        } catch {
            setErrorState({
                message: `Failed to ${isNew ? "add" : "update"} apartment. Please try again.`,
                retry: () => handleSaveApartment(draft, isNew),
            })
        } finally {
            setSaving(false)
        }
    }

    async function handleRefresh(apartmentIds: number[]) {
        if (apartmentIds.length === 0) {
            return
        }

        try {
            const {
                results,
                apartments: refreshed,
                source,
            } = await refreshApartments(apartmentIds, refreshDomains)
            setErrorState(null)
            setDataSource(source)

            // Build a map of successfully refreshed apartments.
            const successMap = new Map<number, Apartment>()
            let failedCount = 0
            if (results) {
                for (const item of results) {
                    if (item.success) {
                        successMap.set(item.id, item.apartment)
                    } else {
                        failedCount++
                    }
                }
            }

            setApartments((current) => {
                return current.map(
                    (apartment) => successMap.get(apartment.id) ?? apartment
                )
            })

            if (failedCount > 0) {
                setFlashMessage(
                    `Refresh completed with ${failedCount} failure${failedCount > 1 ? "s" : ""}.`
                )
            } else {
                setFlashMessage(
                    apartmentIds.length === 1
                        ? "Apartment refresh requested."
                        : `Refresh requested for ${apartmentIds.length} apartments.`
                )
            }
        } catch {
            setErrorState({
                message: `Failed to refresh ${apartmentIds.length} apartment${apartmentIds.length > 1 ? "s" : ""}. Tap to retry.`,
                retry: () => handleRefresh(apartmentIds),
            })
        }
    }

    async function handleRefreshVisible() {
        if (sortedAndFilteredApartments.length === 0) {
            return
        }

        const ids = sortedAndFilteredApartments.map((a) => a.id)
        await handleRefresh(ids)
    }

    async function handleSavePreferences(nextPreferences: Preferences) {
        const { source } = await savePreferences(nextPreferences)
        setPreferences(nextPreferences)
        setDataSource(source)
        const { apartments: loadedApartments, source: apartmentSource } =
            await loadApartments()
        setApartments(loadedApartments)
        setDataSource(apartmentSource)
        setFlashMessage(
            "Preferences saved. Apartments rescored using the latest settings."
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
                        onClick={() => openDrawer("add")}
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
            </header>

            <section className="top-strip">
                <div className="top-strip-card">
                    <span className="card-label">Default sort</span>
                    <strong>Best Available Score</strong>
                    <span>
                        Final Decision Score, otherwise Search Fit Score
                    </span>
                    <span>Tie-breakers: lower rent, then shorter commute</span>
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
                        Add an address first, then refresh only the domains you
                        care about. The app stays usable without API keys, but
                        commute, walking routes, and listing enrichment improve
                        once provider keys are configured.
                    </p>
                </div>

                <ol className="getting-started-list">
                    <li>
                        Add `GEOAPIFY_API_KEY`, `GOOGLE_MAPS_API_KEY`,
                        `OPENROUTESERVICE_API_KEY`, and `RENTCAST_API_KEY` in
                        `.env` when available.
                    </li>
                    <li>
                        Start the stack with `docker-compose up --build` or run
                        the backend and frontend locally.
                    </li>
                    <li>
                        Add apartments by address, then use single or batch
                        refresh to pull in geocoding, commute, subway, and POI
                        data.
                    </li>
                    <li>
                        Open the drawer to review imported listing details
                        before applying them to the working apartment record.
                    </li>
                </ol>

                <p className="helper-copy">
                    Full setup instructions live in the repo `README.md`.
                </p>
            </section>

            <section className="controls-panel" aria-label="Workbench controls">
                <div className="control-group">
                    <span className="group-title">Filters</span>
                    <label>
                        <input
                            aria-label="Filter: Show rejected"
                            type="checkbox"
                            checked={filters.showRejected}
                            onChange={(event) =>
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
                            onChange={(event) =>
                                updateFilter(
                                    "hideMustHaveFailures",
                                    event.target.checked
                                )
                            }
                        />
                        Hide must-have failures
                    </label>
                    <label>
                        <input
                            aria-label="Filter: Show only shortlisted"
                            type="checkbox"
                            checked={filters.showOnlyShortlisted}
                            onChange={(event) =>
                                updateFilter(
                                    "showOnlyShortlisted",
                                    event.target.checked
                                )
                            }
                        />
                        Show only shortlisted
                    </label>
                    <label>
                        <input
                            aria-label="Filter: Show toured only"
                            type="checkbox"
                            checked={filters.showTouredOnly}
                            onChange={(event) =>
                                updateFilter(
                                    "showTouredOnly",
                                    event.target.checked
                                )
                            }
                        />
                        Show toured only
                    </label>
                </div>

                <div className="control-group">
                    <span className="group-title">Sort by</span>
                    <select
                        aria-label="Sort dimension"
                        value={sortDimension}
                        onChange={(event) =>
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
                            "poi",
                        ] as RefreshDomain[]
                    ).map((domain) => (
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
                    onSave={handleSavePreferences}
                />
            </section>

            {flashMessage ? (
                <div
                    className="flash-banner"
                    onClick={() => setFlashMessage("")}
                >
                    {flashMessage}
                </div>
            ) : null}
            {errorState && (
                <div
                    className="flash-banner flash-banner-error"
                    onClick={() => setErrorState(null)}
                >
                    <span>{errorState.message}</span>
                    <button
                        className="secondary-button"
                        type="button"
                        onClick={(e) => {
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
                    <div className="empty-state">Loading comparison board…</div>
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
                            gridTemplateColumns: `240px repeat(${sortedAndFilteredApartments.length}, minmax(300px, 1fr))`,
                        }}
                    >
                        <div className="row-label header-cell">
                            <span className="eyebrow">Comparison rows</span>
                            <strong>Default board</strong>
                            <span>
                                Search fit, review state, must-have visibility,
                                and core location facts stay pinned.
                            </span>
                        </div>

                        {sortedAndFilteredApartments.map((apartment, index) => (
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
                                            {getBestAvailableLabel(apartment)}
                                        </span>
                                        <strong>
                                            {formatScore(
                                                getBestAvailableScore(apartment)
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
                                            handleRefresh([apartment.id])
                                        }
                                    >
                                        Refresh
                                    </button>
                                    <button
                                        className="secondary-button"
                                        type="button"
                                        onClick={() =>
                                            openDrawer("edit", apartment.id)
                                        }
                                    >
                                        Edit
                                    </button>
                                    <button
                                        className="secondary-button"
                                        type="button"
                                        onClick={() =>
                                            openDrawer("review", apartment.id)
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
                        ))}

                        {defaultVisibleRows.map((rowId) => (
                            <ComparisonRow
                                apartmentColumns={sortedAndFilteredApartments}
                                key={rowId}
                                selectedPoiRadiusMiles={
                                    preferences.poiRadiusMiles
                                }
                                commuteScenario={{
                                    destination: preferences.commuteDestination,
                                    hour: preferences.commuteArriveByHour,
                                    minute: preferences.commuteArriveByMinute,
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
                        {sortedAndFilteredApartments.map((apartment) => (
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
                                            apartment.computed.poiContext.counts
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

            {drawerOpen && activeDrawerApartment ? (
                <ApartmentDrawer
                    apartment={activeDrawerApartment}
                    busy={saving}
                    mode={drawerMode}
                    onClose={closeDrawer}
                    onRefresh={(apartmentId) => handleRefresh([apartmentId])}
                    onSave={handleSaveApartment}
                />
            ) : null}
        </div>
    )
}

function PreferencesPanel({
    onSave,
    preferences,
}: {
    onSave: (preferences: Preferences) => Promise<void>
    preferences: Preferences
}) {
    const [draft, setDraft] = useState<Preferences>(preferences)
    const [saving, setSaving] = useState(false)

    useEffect(() => {
        setDraft(preferences)
    }, [preferences])

    function update<K extends keyof Preferences>(
        key: K,
        value: Preferences[K]
    ) {
        setDraft((current) => ({ ...current, [key]: value }))
    }

    async function handleSubmit() {
        setSaving(true)
        try {
            await onSave(draft)
        } finally {
            setSaving(false)
        }
    }

    return (
        <details className="control-group preferences-group">
            <summary className="group-title">Preferences</summary>
            <label>
                Budget min
                <input
                    type="number"
                    value={draft.budgetMin}
                    onChange={(event) =>
                        update("budgetMin", Number(event.target.value))
                    }
                />
            </label>
            <label>
                Budget max
                <input
                    type="number"
                    value={draft.budgetMax}
                    onChange={(event) =>
                        update("budgetMax", Number(event.target.value))
                    }
                />
            </label>
            <label>
                Sq ft min
                <input
                    type="number"
                    value={draft.squareFeetMin}
                    onChange={(event) =>
                        update("squareFeetMin", Number(event.target.value))
                    }
                />
            </label>
            <label>
                Sq ft ideal
                <input
                    type="number"
                    value={draft.squareFeetIdeal}
                    onChange={(event) =>
                        update("squareFeetIdeal", Number(event.target.value))
                    }
                />
            </label>
            <label>
                Bedrooms min
                <input
                    type="number"
                    value={draft.bedroomsMin}
                    onChange={(event) =>
                        update("bedroomsMin", Number(event.target.value))
                    }
                />
            </label>
            <label>
                Bedrooms max
                <input
                    type="number"
                    value={draft.bedroomsMax}
                    onChange={(event) =>
                        update("bedroomsMax", Number(event.target.value))
                    }
                />
            </label>
            <label>
                Bathrooms min
                <input
                    type="number"
                    step="0.5"
                    value={draft.bathroomsMin}
                    onChange={(event) =>
                        update("bathroomsMin", Number(event.target.value))
                    }
                />
            </label>
            <label>
                Bathrooms max
                <input
                    type="number"
                    step="0.5"
                    value={draft.bathroomsMax}
                    onChange={(event) =>
                        update("bathroomsMax", Number(event.target.value))
                    }
                />
            </label>
            <label>
                POI radius (miles)
                <input
                    type="number"
                    step="0.25"
                    value={draft.poiRadiusMiles}
                    onChange={(event) =>
                        update("poiRadiusMiles", Number(event.target.value))
                    }
                />
            </label>
            <label>
                Commute destination
                <input
                    value={draft.commuteDestination}
                    onChange={(event) =>
                        update("commuteDestination", event.target.value)
                    }
                    placeholder="Office address"
                />
            </label>
            <div className="arrive-display">
                <span className="arrive-label">
                    Arrive{" "}
                    {formatTime(
                        draft.commuteArriveByHour,
                        draft.commuteArriveByMinute
                    )}
                </span>
            </div>
            <div className="field-row">
                <label>
                    Arrive hour
                    <input
                        type="number"
                        min="0"
                        max="23"
                        value={draft.commuteArriveByHour}
                        onChange={(event) =>
                            update(
                                "commuteArriveByHour",
                                Number(event.target.value)
                            )
                        }
                    />
                </label>
                <label>
                    Arrive minute
                    <input
                        type="number"
                        min="0"
                        max="59"
                        value={draft.commuteArriveByMinute}
                        onChange={(event) =>
                            update(
                                "commuteArriveByMinute",
                                Number(event.target.value)
                            )
                        }
                    />
                </label>
            </div>
            <div className="field-row">
                <PreferenceSelect
                    label="Elevator"
                    value={draft.elevatorImportance}
                    onChange={(value) => update("elevatorImportance", value)}
                />
                <PreferenceSelect
                    label="Laundry"
                    value={draft.laundryImportance}
                    onChange={(value) => update("laundryImportance", value)}
                />
                <PreferenceSelect
                    label="Dishwasher"
                    value={draft.dishwasherImportance}
                    onChange={(value) => update("dishwasherImportance", value)}
                />
                <PreferenceSelect
                    label="Doorman"
                    value={draft.doormanImportance}
                    onChange={(value) => update("doormanImportance", value)}
                />
                <PreferenceSelect
                    label="Live-in super"
                    value={draft.liveInSuperImportance}
                    onChange={(value) => update("liveInSuperImportance", value)}
                />
            </div>
            <label>
                <input
                    type="checkbox"
                    checked={draft.laundryInUnitPreferred}
                    onChange={(event) =>
                        update("laundryInUnitPreferred", event.target.checked)
                    }
                />
                Prefer in-unit laundry over in-building
            </label>
            <button
                className="secondary-button"
                type="button"
                onClick={handleSubmit}
                disabled={saving}
            >
                {saving ? "Saving…" : "Save preferences"}
            </button>
        </details>
    )
}

function PreferenceSelect({
    label,
    value,
    onChange,
}: {
    label: string
    value: Importance
    onChange: (value: Importance) => void
}) {
    return (
        <label>
            {label}
            <select
                value={value}
                onChange={(event) => onChange(event.target.value as Importance)}
            >
                <option value="must_have">Must have</option>
                <option value="nice_to_have">Nice to have</option>
                <option value="dont_care">Don't care</option>
            </select>
        </label>
    )
}

function ComparisonRow({
    apartmentColumns,
    rowId,
    selectedPoiRadiusMiles,
    commuteScenario,
}: {
    apartmentColumns: Apartment[]
    rowId: (typeof defaultVisibleRows)[number]
    selectedPoiRadiusMiles: number
    commuteScenario?: { destination: string; hour: number; minute: number }
}) {
    const labelMap: Record<(typeof defaultVisibleRows)[number], string> = {
        address: "Address",
        rent: "Rent",
        pricePerSqft: "Price/sqft",
        bedsBaths: "Beds/Baths",
        status: "Status",
        searchFit: "Search Fit",
        reviewAdjustment: "Review Adjustment",
        finalDecision: "Final Decision",
        locationFit: "Location Fit",
        apartmentSpecFit: "Apartment Spec Fit",
        commuteScenario: "Commute scenario",
        commute: "Commute",
        subway: "Subway",
        essentials: "Essentials",
        mustHaveStatus: "Must-have status",
        keyFeatures: "Key features",
        tags: "Tags",
        warnings: "Warnings",
        shortNote: "Short note",
    }

    return (
        <>
            <div className="row-label">{labelMap[rowId]}</div>
            {apartmentColumns.map((apartment) => (
                <div className="cell" key={`${rowId}-${apartment.id}`}>
                    {renderCell(
                        rowId,
                        apartment,
                        selectedPoiRadiusMiles,
                        commuteScenario
                    )}
                </div>
            ))}
        </>
    )
}

function renderCell(
    rowId: (typeof defaultVisibleRows)[number],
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

function formatContextRadiusSummary(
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

function renderContextFreshness(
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

export default App
