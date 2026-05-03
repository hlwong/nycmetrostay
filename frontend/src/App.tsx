import { useEffect, useMemo, useState } from "react"
import { createBlankApartment } from "./apartment-utils"
import type { DataSource } from "./api"
import {
    emitExternalHandoffTelemetry,
    emitWorkspaceInteractionTelemetry,
    installOperationalTelemetryCapture
} from "./api"
import ApartmentDrawer from "./components/ApartmentDrawer"
import MapTab from "./components/MapTab"
import { PreferencesPanel } from "./components/PreferencesPanel"
import { CompareSheet } from "./components/workspace/CompareSheet"
import { PropertySheet } from "./components/workspace/PropertySheet"
import {
    QuickAddForm,
    type QuickAddValues
} from "./components/workspace/QuickAddForm"
import { ResultsPane } from "./components/workspace/ResultsPane"
import {
    buildApartmentGoogleMapsUrl,
    buildCommuteGoogleMapsUrl,
    buildPoiGoogleMapsUrl
} from "./googleMaps"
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
    MapPoiPoint,
    Preferences,
    RefreshDomain
} from "./types"
import type { SortDimension } from "./workbench"
import {
    refreshDomainLabels,
    sortLabels,
    workflowFilterLabels
} from "./workbench"

interface AppProps {
    initialApartments?: Apartment[]
    initialSource?: DataSource
}

function openExternalUrl(url: string | null): boolean {
    if (url == null || typeof window === "undefined") {
        return false
    }

    window.open(url, "_blank", "noopener,noreferrer")
    return true
}

function App({ initialApartments, initialSource }: AppProps) {
    const { flashMessage, errorState, setFlashMessage, setErrorState } =
        useAppState()
    const [focusedApartmentId, setFocusedApartmentId] = useState<number | null>(
        null
    )
    const [focusedApartmentOrigin, setFocusedApartmentOrigin] =
        useState<DrawerOrigin>("board")
    const [compareApartmentIds, setCompareApartmentIds] = useState<number[]>([])
    const [compareMode, setCompareMode] = useState(false)
    const [quickAddOpen, setQuickAddOpen] = useState(false)
    const [drawerOrigin, setDrawerOrigin] = useState<DrawerOrigin>("board")
    const [pendingQuickAddAddress, setPendingQuickAddAddress] = useState("")

    const {
        apartments,
        dataSource,
        sourceState,
        vendorEnrichmentEnabled,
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
        sortedAndFilteredApartments,
        updateFilter,
        toggleRefreshDomain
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

    useEffect(() => {
        if (apartments.length === 0) {
            setFocusedApartmentId(null)
            setFocusedApartmentOrigin("board")
            return
        }

        const focusedStillExists = apartments.some(
            apartment => apartment.id === focusedApartmentId
        )
        if (!focusedStillExists) {
            setFocusedApartmentId(
                sortedAndFilteredApartments[0]?.id ?? apartments[0].id
            )
        }
    }, [apartments, focusedApartmentId, sortedAndFilteredApartments])

    useEffect(() => {
        setCompareApartmentIds(current =>
            current.filter(id =>
                apartments.some(apartment => apartment.id === id)
            )
        )
    }, [apartments])

    useEffect(() => {
        if (compareMode && compareApartmentIds.length < 2) {
            setCompareMode(false)
        }
    }, [compareApartmentIds, compareMode])

    useEffect(() => {
        if (pendingQuickAddAddress.trim() === "") {
            return
        }

        const createdApartment = apartments.find(
            apartment =>
                apartment.addressInput.trim() === pendingQuickAddAddress.trim()
        )
        if (createdApartment == null) {
            return
        }

        setFocusedApartmentId(createdApartment.id)
        setFocusedApartmentOrigin("board")
        setPendingQuickAddAddress("")
        setQuickAddOpen(false)
        emitWorkspaceInteractionTelemetry("apartment_focus_changed", {
            apartment_id: createdApartment.id,
            source_surface: "quick_add"
        })
    }, [apartments, pendingQuickAddAddress])

    const focusedApartment =
        apartments.find(apartment => apartment.id === focusedApartmentId) ??
        null

    const comparedApartments = useMemo(
        () =>
            sortedAndFilteredApartments.filter(apartment =>
                compareApartmentIds.includes(apartment.id)
            ),
        [compareApartmentIds, sortedAndFilteredApartments]
    )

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

    async function handleSaveApartment(draft: ApartmentDraft, isNew: boolean) {
        setSaving(true)
        await handleSaveApartmentHook(draft, isNew, closeDrawer)
        setSaving(false)
    }

    async function handleRefresh(
        apartmentIds: number[],
        domains: RefreshDomain[] = refreshDomains
    ) {
        await handleRefreshHook(apartmentIds, domains)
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

    function handleFocusApartment(apartmentId: number, sourceSurface: string) {
        setFocusedApartmentId(apartmentId)
        setFocusedApartmentOrigin(sourceSurface === "map" ? "map" : "board")
        emitWorkspaceInteractionTelemetry("apartment_focus_changed", {
            apartment_id: apartmentId,
            source_surface: sourceSurface
        })
    }

    function handleToggleCompare(apartmentId: number) {
        setCompareApartmentIds(current => {
            const next = current.includes(apartmentId)
                ? current.filter(id => id !== apartmentId)
                : [...current, apartmentId]

            emitWorkspaceInteractionTelemetry("compare_set_changed", {
                apartment_id: apartmentId,
                compare_count: next.length,
                action: current.includes(apartmentId) ? "removed" : "added"
            })

            return next
        })
    }

    function handleEnterCompareMode() {
        if (compareApartmentIds.length < 2) {
            return
        }

        setCompareMode(true)
        emitWorkspaceInteractionTelemetry("compare_mode_entered", {
            compare_count: compareApartmentIds.length
        })
    }

    function handleExitCompareMode() {
        setCompareMode(false)
        emitWorkspaceInteractionTelemetry("compare_mode_exited", {
            compare_count: compareApartmentIds.length
        })
    }

    async function handleQuickAdd(values: QuickAddValues) {
        const nextId =
            apartments.reduce(
                (max, apartment) => Math.max(max, apartment.id),
                100
            ) + 1
        const draft = createBlankApartment(nextId)
        draft.addressInput = values.addressInput
        draft.addressNormalized = values.addressInput
        draft.listingUrl = values.listingUrl
        draft.rent = values.rent
        draft.bedrooms = values.bedrooms
        draft.bathrooms = values.bathrooms

        setPendingQuickAddAddress(values.addressInput)
        setSaving(true)
        await handleSaveApartmentHook(draft, true, () => {
            setQuickAddOpen(false)
        })
        setSaving(false)
    }

    function handleOpenApartmentGoogleMaps(apartmentId: number) {
        const apartment = apartments.find(item => item.id === apartmentId)
        if (apartment == null) {
            return
        }

        const opened = openExternalUrl(buildApartmentGoogleMapsUrl(apartment))
        if (opened) {
            emitExternalHandoffTelemetry("google_maps_handoff", {
                apartment_id: apartmentId,
                target_kind: "apartment",
                source_surface: "property_sheet"
            })
        }
    }

    function handleOpenCommuteGoogleMaps(apartmentId: number) {
        const apartment = apartments.find(item => item.id === apartmentId)
        if (apartment == null) {
            return
        }

        const opened = openExternalUrl(
            buildCommuteGoogleMapsUrl(apartment, preferences)
        )
        if (opened) {
            emitExternalHandoffTelemetry("google_maps_handoff", {
                apartment_id: apartmentId,
                target_kind: "commute",
                source_surface: "property_sheet"
            })
        }
    }

    function handleOpenPoiGoogleMaps(point: MapPoiPoint) {
        const opened = openExternalUrl(buildPoiGoogleMapsUrl(point))
        if (opened) {
            emitExternalHandoffTelemetry("google_maps_handoff", {
                apartment_id: point.apartmentId,
                target_kind: "poi",
                source_surface: "property_sheet"
            })
        }
    }

    function handleShowPoi(point: MapPoiPoint) {
        handleFocusApartment(point.apartmentId, "property_sheet_poi")
        setFlashMessage(`Map focus will stay on ${point.name}.`)
    }

    return (
        <div className="app-shell workspace-shell-root">
            <header className="page-header workspace-header">
                <div>
                    <p className="eyebrow">Desktop Comparison Workbench</p>
                    <h1>Map-first workspace</h1>
                    <p className="page-copy">
                        Keep results, the map, and the selected apartment in
                        view. This pass favors faster scanning, explicit compare
                        mode, and Google Maps handoff outside the in-app
                        renderer.
                    </p>
                </div>

                <div className="header-actions">
                    <button
                        className="primary-button"
                        type="button"
                        onClick={() => setQuickAddOpen(true)}
                    >
                        Quick add
                    </button>
                    <button
                        className="secondary-button"
                        type="button"
                        onClick={handleRefreshVisible}
                        disabled={sortedAndFilteredApartments.length === 0}
                    >
                        Refresh visible ({sortedAndFilteredApartments.length})
                    </button>
                </div>
            </header>

            <section className="workspace-toolbar">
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
                        (vendorEnrichmentEnabled
                            ? ["vendor", "geocode", "commute", "subway", "poi"]
                            : [
                                  "geocode",
                                  "commute",
                                  "subway",
                                  "poi"
                              ]) as RefreshDomain[]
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
            {errorState ? (
                <div
                    className="flash-banner flash-banner-error"
                    role="status"
                    aria-live="polite"
                >
                    <span>{errorState.message}</span>
                    <button
                        className="secondary-button"
                        type="button"
                        onClick={() => errorState.retry?.()}
                    >
                        Retry
                    </button>
                </div>
            ) : null}

            <main className="workspace-shell">
                <div className="workspace-left-rail">
                    {quickAddOpen ? (
                        <QuickAddForm
                            busy={saving}
                            onCancel={() => {
                                setQuickAddOpen(false)
                                setPendingQuickAddAddress("")
                            }}
                            onSubmit={handleQuickAdd}
                        />
                    ) : null}

                    <ResultsPane
                        apartments={sortedAndFilteredApartments}
                        compareApartmentIds={compareApartmentIds}
                        focusedApartmentId={focusedApartmentId}
                        onCompareSelected={handleEnterCompareMode}
                        onFocusApartment={handleFocusApartment}
                        onRefreshApartment={apartmentId =>
                            handleRefresh([apartmentId])
                        }
                        onToggleCompare={handleToggleCompare}
                    />

                    <PreferencesPanel
                        preferences={preferences}
                        onSave={handleSavePreferencesWrapper}
                    />
                </div>

                <section className="workspace-map-pane">
                    {loading ? (
                        <div className="empty-state">Loading workspace…</div>
                    ) : null}
                    {!loading && apartments.length === 0 ? (
                        <div className="empty-state">
                            No apartments match the current shell.
                        </div>
                    ) : null}
                    <MapTab
                        apartments={apartments}
                        dataSource={dataSource}
                        loading={loading}
                        onOpenDrawer={(mode, apartmentId) => {
                            if (apartmentId != null) {
                                handleFocusApartment(apartmentId, "map")
                            }
                            if (mode !== "edit") {
                                openDrawerFromOrigin(mode, apartmentId, "map")
                            }
                        }}
                        onCloseDrawer={closeDrawer}
                        visible
                        activeApartmentId={focusedApartmentId}
                    />
                </section>

                {compareMode ? (
                    <CompareSheet
                        apartments={comparedApartments}
                        onClose={handleExitCompareMode}
                        preferences={preferences}
                    />
                ) : (
                    <PropertySheet
                        apartment={focusedApartment}
                        compareApartmentIds={compareApartmentIds}
                        mapApartment={null}
                        origin={focusedApartmentOrigin}
                        preferences={preferences}
                        onClose={() => setFocusedApartmentId(null)}
                        onEdit={apartmentId =>
                            openDrawerFromOrigin(
                                "edit",
                                apartmentId,
                                focusedApartmentOrigin
                            )
                        }
                        onOpenApartmentGoogleMaps={
                            handleOpenApartmentGoogleMaps
                        }
                        onOpenCommuteGoogleMaps={handleOpenCommuteGoogleMaps}
                        onOpenPoiGoogleMaps={handleOpenPoiGoogleMaps}
                        onOpenReview={apartmentId =>
                            openDrawerFromOrigin(
                                "review",
                                apartmentId,
                                focusedApartmentOrigin
                            )
                        }
                        onRefresh={apartmentId =>
                            handleRefresh(
                                [apartmentId],
                                focusedApartmentOrigin === "map"
                                    ? ["map_data"]
                                    : refreshDomains
                            )
                        }
                        onShowPoi={handleShowPoi}
                        onToggleCompare={handleToggleCompare}
                    />
                )}
            </main>

            {drawerOpen && activeDrawerApartment ? (
                <ApartmentDrawer
                    apartment={activeDrawerApartment}
                    busy={saving}
                    mode={drawerMode}
                    provenance={drawerProvenance}
                    onClose={closeDrawer}
                    onRefresh={(apartmentId, domains) =>
                        handleRefresh([apartmentId], domains)
                    }
                    onOpenApartmentGoogleMaps={handleOpenApartmentGoogleMaps}
                    onOpenCommuteGoogleMaps={handleOpenCommuteGoogleMaps}
                    commuteDestination={preferences.commuteDestination}
                    onSave={handleSaveApartment}
                />
            ) : null}
        </div>
    )
}

export default App
