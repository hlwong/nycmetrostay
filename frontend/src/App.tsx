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
import { Alert, AlertDescription } from "./components/ui/alert"
import { Button } from "./components/ui/button"
import { Card } from "./components/ui/card"
import { Checkbox } from "./components/ui/checkbox"
import { Empty, EmptyDescription, EmptyTitle } from "./components/ui/empty"
import {
    Field,
    FieldDescription,
    FieldGroup,
    FieldLabel,
    FieldLegend,
    FieldSet
} from "./components/ui/field"
import {
    Select,
    SelectContent,
    SelectGroup,
    SelectItem,
    SelectTrigger,
    SelectValue
} from "./components/ui/select"
import { ToggleGroup, ToggleGroupItem } from "./components/ui/toggle-group"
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
        closeDrawer,
        restoreDrawerFocus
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
        <div className="mx-auto w-full max-w-[1680px] px-7 py-8">
            <header className="mx-auto mb-5 grid max-w-[1680px] gap-4 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-start">
                <div className="space-y-3">
                    <p className="eyebrow">Desktop Comparison Workbench</p>
                    <div className="space-y-2">
                        <h1 className="text-[2.6rem] font-semibold tracking-[-0.05em] text-[var(--foreground)] md:text-[3.2rem]">
                            Map-first workspace
                        </h1>
                        <p className="max-w-3xl text-sm leading-6 text-[var(--muted-foreground)]">
                            Keep results, the map, and the selected apartment in
                            view. This pass favors faster scanning, explicit
                            compare mode, and Google Maps handoff outside the
                            in-app renderer.
                        </p>
                    </div>
                </div>

                <div className="flex flex-wrap items-start gap-3">
                    <Button type="button" onClick={() => setQuickAddOpen(true)}>
                        Quick add
                    </Button>
                    <Button
                        variant="secondary"
                        type="button"
                        onClick={handleRefreshVisible}
                        disabled={sortedAndFilteredApartments.length === 0}
                    >
                        Refresh visible ({sortedAndFilteredApartments.length})
                    </Button>
                </div>
            </header>

            <Card className="mx-auto mb-4 max-w-[1680px] p-4">
                <FieldGroup className="grid gap-4 lg:grid-cols-[1fr_1.1fr_minmax(180px,.75fr)_1.45fr] lg:items-start">
                    <FieldSet>
                        <FieldLegend variant="label">Filters</FieldLegend>
                        <FieldGroup className="gap-3">
                            <Field orientation="horizontal">
                                <Checkbox
                                    aria-label="Filter: Show rejected"
                                    checked={filters.showRejected}
                                    onCheckedChange={checked =>
                                        updateFilter(
                                            "showRejected",
                                            checked === true
                                        )
                                    }
                                />
                                <FieldLabel>Show rejected</FieldLabel>
                            </Field>
                            <Field orientation="horizontal">
                                <Checkbox
                                    aria-label="Filter: Hide must-have failures"
                                    checked={filters.hideMustHaveFailures}
                                    onCheckedChange={checked =>
                                        updateFilter(
                                            "hideMustHaveFailures",
                                            checked === true
                                        )
                                    }
                                />
                                <FieldLabel>Hide must-have failures</FieldLabel>
                            </Field>
                        </FieldGroup>
                    </FieldSet>

                    <FieldSet>
                        <FieldLegend variant="label">
                            Workflow filter
                        </FieldLegend>
                        <FieldDescription>
                            Keep the list scoped to the current review step.
                        </FieldDescription>
                        <ToggleGroup
                            aria-label="Workflow filter"
                            className="w-full flex-wrap"
                            type="single"
                            value={filters.workflowFilter}
                            onValueChange={value => {
                                if (value !== "") {
                                    updateFilter(
                                        "workflowFilter",
                                        value as keyof typeof workflowFilterLabels
                                    )
                                }
                            }}
                        >
                            {(
                                Object.entries(workflowFilterLabels) as [
                                    keyof typeof workflowFilterLabels,
                                    string
                                ][]
                            ).map(([value, label]) => (
                                <ToggleGroupItem
                                    key={value}
                                    aria-label={`Workflow filter: ${label}`}
                                    value={value}
                                >
                                    {label}
                                </ToggleGroupItem>
                            ))}
                        </ToggleGroup>
                    </FieldSet>

                    <FieldSet>
                        <FieldLegend variant="label">Sort by</FieldLegend>
                        <Field>
                            <FieldLabel
                                className="sr-only"
                                htmlFor="sort-dimension"
                            >
                                Sort dimension
                            </FieldLabel>
                            <Select
                                value={sortDimension}
                                onValueChange={value =>
                                    setSortDimension(value as SortDimension)
                                }
                            >
                                <SelectTrigger
                                    id="sort-dimension"
                                    aria-label="Sort dimension"
                                    className="w-full"
                                >
                                    <SelectValue placeholder="Choose sort" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectGroup>
                                        {Object.entries(sortLabels).map(
                                            ([key, label]) => (
                                                <SelectItem
                                                    key={key}
                                                    value={key}
                                                >
                                                    {label}
                                                </SelectItem>
                                            )
                                        )}
                                    </SelectGroup>
                                </SelectContent>
                            </Select>
                        </Field>
                    </FieldSet>

                    <FieldSet>
                        <FieldLegend variant="label">
                            Refresh domains
                        </FieldLegend>
                        <FieldDescription>
                            Explicit refresh only. Cache stays primary until you
                            choose a domain to refresh.
                        </FieldDescription>
                        <FieldGroup className="grid gap-3 md:grid-cols-2">
                            {(
                                (vendorEnrichmentEnabled
                                    ? [
                                          "vendor",
                                          "geocode",
                                          "commute",
                                          "subway",
                                          "poi"
                                      ]
                                    : [
                                          "geocode",
                                          "commute",
                                          "subway",
                                          "poi"
                                      ]) as RefreshDomain[]
                            ).map(domain => (
                                <Field key={domain} orientation="horizontal">
                                    <Checkbox
                                        aria-label={`Refresh domain: ${refreshDomainLabels[domain]}`}
                                        checked={refreshDomains.includes(
                                            domain
                                        )}
                                        onCheckedChange={() =>
                                            toggleRefreshDomain(domain)
                                        }
                                    />
                                    <FieldLabel>
                                        {refreshDomainLabels[domain]}
                                    </FieldLabel>
                                </Field>
                            ))}
                        </FieldGroup>
                    </FieldSet>
                </FieldGroup>
            </Card>

            {flashMessage ? (
                <button
                    type="button"
                    className="mx-auto mb-4 flex w-full max-w-[1680px] items-center justify-between rounded-2xl border border-[var(--border-strong)] bg-[var(--surface-strong)] px-4 py-3 text-left text-sm text-[var(--foreground)] shadow-[var(--shadow-soft)]"
                    onClick={() => setFlashMessage("")}
                >
                    {flashMessage}
                </button>
            ) : null}
            {errorState ? (
                <Alert
                    className="mx-auto mb-4 max-w-[1680px]"
                    aria-live="polite"
                    role="status"
                    variant="destructive"
                >
                    <AlertDescription>{errorState.message}</AlertDescription>
                    <Button
                        variant="secondary"
                        type="button"
                        onClick={() => errorState.retry?.()}
                    >
                        Retry
                    </Button>
                </Alert>
            ) : null}

            <main className="mx-auto grid max-w-[1680px] gap-4 xl:grid-cols-[minmax(320px,420px)_minmax(520px,1fr)_minmax(320px,420px)]">
                <div className="space-y-4">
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

                <Card className="min-h-[720px] overflow-hidden p-0 shadow-[var(--shadow-soft)]">
                    {loading ? (
                        <Empty className="m-4 border border-dashed">
                            <EmptyTitle>Loading workspace…</EmptyTitle>
                        </Empty>
                    ) : null}
                    {!loading && apartments.length === 0 ? (
                        <Empty className="m-4 border border-dashed">
                            <EmptyTitle>
                                No apartments match the current shell.
                            </EmptyTitle>
                            <EmptyDescription>
                                Adjust filters or add another address to bring
                                results back into the workspace.
                            </EmptyDescription>
                        </Empty>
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
                </Card>

                <div className="min-w-0">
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
                            onOpenCommuteGoogleMaps={
                                handleOpenCommuteGoogleMaps
                            }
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
                </div>
            </main>

            {drawerOpen && activeDrawerApartment ? (
                <ApartmentDrawer
                    apartment={activeDrawerApartment}
                    busy={saving}
                    mode={drawerMode}
                    provenance={drawerProvenance}
                    onClose={closeDrawer}
                    onRestoreFocus={restoreDrawerFocus}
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
