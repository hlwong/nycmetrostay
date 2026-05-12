import {
    type CSSProperties,
    useCallback,
    useEffect,
    useMemo,
    useRef,
    useState
} from "react"
import { toast } from "sonner"
import { generateRequestId } from "@/api/request-id"
import { ApartmentDataTable } from "@/components/apartment-data-table"
import { AppSidebar } from "@/components/app-sidebar"
import { ErrorBanner } from "@/components/ErrorBanner"
import { ErrorBoundary } from "@/components/ErrorBoundary"
import { LoadingBanner } from "@/components/LoadingBanner"
import { MapViewport } from "@/components/map/MapViewport"
import { QuickFilterBar } from "@/components/QuickFilterBar"
import { SiteHeader } from "@/components/site-header"
import { Button } from "@/components/ui/button"
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar"
import { AddApartmentSheet } from "@/components/workspace/AddApartmentSheet"
import { ApartmentDetailsDialog } from "@/components/workspace/ApartmentDetailsDialog"
import { CompareSheet } from "@/components/workspace/CompareSheet"
import { useWorkspaceFilters } from "@/hooks/useWorkspaceFilters"
import { formatRent } from "@/lib/formatting"
import { useFaro } from "@/observability/faro.context"
import type { Apartment, ApartmentInput, SortFilter } from "@/types"

import { limitCompareSelection } from "@/utils/compare"

function uniqueApartments(apartments: Apartment[]) {
    return Array.from(new Map(apartments.map(a => [a.id, a])).values())
}

// --- Loading state UI ---

function App() {
    const faro = useFaro()

    // T5.1: Direct hook invocation — no pre-loaded argument (hook fetches itself)
    const workspace = useWorkspaceFilters([], faro)

    const [selectedId, setSelectedId] = useState<number | null>(null)
    const [compareOpen, setCompareOpen] = useState(false)
    const [detailsOpen, setDetailsOpen] = useState(false)
    const [detailsApartmentId, setDetailsApartmentId] = useState<number | null>(
        null
    )
    const [apartmentSheetOpen, setApartmentSheetOpen] = useState(false)
    const [apartmentSheetMode, setApartmentSheetMode] = useState<
        "create" | "edit" | "view"
    >("create")
    const [apartmentSheetTarget, setApartmentSheetTarget] =
        useState<Apartment | null>(null)
    const apartmentSheetReturnFocusRef = useRef<HTMLElement | null>(null)
    const [compareSelectedIds, setCompareSelectedIds] = useState<number[]>([])
    const [pinsVisible, setPinsVisible] = useState(true)
    const [tablePagination, setTablePagination] = useState({
        pageIndex: 0,
        pageSize: 5
    })

    // Responsive panel state
    const panelContainerRef = useRef<HTMLDivElement>(null)
    const [isNarrowLayout, setIsNarrowLayout] = useState(
        () => typeof window !== "undefined" && window.innerWidth < 768
    )
    const [mapExpanded, setMapExpanded] = useState(false)
    const [mapZoom, setMapZoom] = useState(15)

    const checkLayoutWidth = useCallback(() => {
        const el = panelContainerRef.current
        if (el) {
            setIsNarrowLayout(el.clientWidth < 768)
        }
    }, [])

    useEffect(() => {
        checkLayoutWidth()
        const el = panelContainerRef.current
        if (!el) return
        const observer = new ResizeObserver(() => checkLayoutWidth())
        observer.observe(el)
        return () => observer.disconnect()
    }, [checkLayoutWidth])

    // Use apartments from hook's internal state (T4.2)
    const apartmentList = workspace.apartments

    // Clamp pagination page index to available pages when data changes
    const clampedPagination = useMemo(() => {
        const pageIdx = tablePagination.pageIndex
        const pageSize = tablePagination.pageSize
        const maxPages = Math.max(workspace.derived.visibleApartments.length, 1)
        const maxPageIndex = Math.ceil(maxPages / pageSize) - 1
        return {
            ...tablePagination,
            pageIndex: Math.min(pageIdx, Math.max(0, maxPageIndex))
        }
    }, [tablePagination, workspace.derived.visibleApartments.length])

    // Determine selected apartment from visible data (fallback to first available)
    const selectedApartment =
        workspace.derived.visibleApartments.find(a => a.id === selectedId) ??
        null

    const activeSelectedId = workspace.derived.visibleApartments.some(
        a => a.id === selectedId
    )
        ? selectedId
        : (selectedApartment?.id ?? null)

    const normalizedCompareSelectedIds = useMemo(
        () => limitCompareSelection(compareSelectedIds),
        [compareSelectedIds]
    )

    const compareApartments = uniqueApartments(
        [
            selectedApartment,
            ...workspace.derived.visibleApartments.filter(a =>
                normalizedCompareSelectedIds.includes(a.id)
            )
        ].filter((a): a is Apartment => a !== null)
    ).slice(0, 3)
    const canCompare = normalizedCompareSelectedIds.length >= 2
    const detailsApartment =
        apartmentList.find(a => a.id === detailsApartmentId) ??
        selectedApartment

    // --- UI handler wrappers (dispatch + map focus mode) ---

    /** Emit a flow-level telemetry event through Faro. Silently no-ops when Faro is gated. */
    function pushFlowEvent(payload: Record<string, string>) {
        try {
            faro?.api.pushEvent("flow_event", payload)
        } catch {
            // fire-and-forget — don't let telemetry failures affect the app
        }
    }

    function handleSearchQueryChange(value: string) {
        workspace.actions.setSearchQuery(value)
        if (value.trim()) {
            pushFlowEvent({
                event_name: "viewport_search",
                flow_name: "workspace_interaction",
                outcome: "success",
                context: `search: ${value.slice(0, 80)}`,
                request_id: generateRequestId()
            })
        }
    }

    function handleBedroomsChange(value: "all" | "studio" | "1br" | "2br") {
        workspace.actions.setBedrooms(value)
        if (value !== "all") {
            pushFlowEvent({
                event_name: "viewport_search",
                flow_name: "workspace_interaction",
                outcome: "success",
                context: `bedrooms: ${value}`,
                request_id: generateRequestId()
            })
        }
    }

    function handlePriceRangeChange(value: [number, number]) {
        workspace.actions.setPriceRange(value)
        pushFlowEvent({
            event_name: "viewport_search",
            flow_name: "workspace_interaction",
            outcome: "success",
            context: `price: $${value[0]}-$${value[1]}`,
            request_id: generateRequestId()
        })
    }

    function handleSortChange(value: string) {
        workspace.actions.setSort(value as SortFilter)
    }

    function handleAmenityToggle(value: string, checked: boolean) {
        if (checked) {
            workspace.actions.setSelectedAmenities(prev =>
                Array.from(new Set([...prev, value]))
            )
        } else {
            workspace.actions.setSelectedAmenities(prev =>
                prev.filter(item => item !== value)
            )
        }
    }

    function handleTransitToggle(value: string, checked: boolean) {
        if (checked) {
            workspace.actions.setSelectedTransitFilters(prev =>
                Array.from(new Set([...prev, value]))
            )
        } else {
            workspace.actions.setSelectedTransitFilters(prev =>
                prev.filter(item => item !== value)
            )
        }
    }

    function handleExclusionToggle(value: string, checked: boolean) {
        if (checked) {
            workspace.actions.setSelectedExclusionFilters(prev =>
                Array.from(new Set([...prev, value]))
            )
        } else {
            workspace.actions.setSelectedExclusionFilters(prev =>
                prev.filter(item => item !== value)
            )
        }
    }

    function handleSelectApartment(id: number | null) {
        setSelectedId(id)
        if (id !== null) {
            pushFlowEvent({
                event_name: "apartment_focus_changed",
                flow_name: "workspace_interaction",
                outcome: "success",
                context: `selected apartment ${id}`,
                request_id: generateRequestId()
            })
        }
    }

    function handleCompareSelectedIdsChange(ids: number[]) {
        const previous = compareSelectedIds
        setCompareSelectedIds(limitCompareSelection(ids))
        if (
            ids.length !== previous.length ||
            ids.some((id, i) => id !== previous[i])
        ) {
            pushFlowEvent({
                event_name: "compare_set_changed",
                flow_name: "workspace_interaction",
                outcome: "success",
                context: `compare_count: ${Math.min(ids.length, 3)}`,
                request_id: generateRequestId()
            })
        }
    }

    function handleCompareOpenChange(open: boolean) {
        setCompareOpen(open)
        pushFlowEvent({
            event_name: open ? "compare_mode_entered" : "compare_mode_exited",
            flow_name: "workspace_interaction",
            outcome: "success",
            context: `compare_count: ${normalizedCompareSelectedIds.length}`,
            request_id: generateRequestId()
        })
    }

    // --- Apartment CRUD handlers (T4.1: now using hook's saveApartment) ---

    async function handleSaveApartment(apartment: ApartmentInput) {
        const normalizedAddress = apartment.addressInput.trim().toLowerCase()
        const duplicate = apartmentList.some(current => {
            if (current.id === apartment.id) return false
            return (
                current.addressInput.trim().toLowerCase() === normalizedAddress
            )
        })

        if (duplicate) {
            toast.error("That address already exists in the list.")
            return
        }

        const result = await workspace.actions.saveApartment(apartment)

        if (!result.success) {
            toast.error(result.error ?? "Failed to save apartment.")
            return
        }

        toast.success(apartment.id ? "Apartment updated." : "Apartment added.")
    }

    function handleApartmentSheetOpenChange(nextOpen: boolean) {
        setApartmentSheetOpen(nextOpen)
        if (!nextOpen) {
            const trigger = apartmentSheetReturnFocusRef.current
            if (trigger) {
                window.setTimeout(() => trigger.focus(), 0)
            }
        }
    }

    function openAddApartment(trigger?: HTMLElement) {
        apartmentSheetReturnFocusRef.current = trigger ?? null
        setApartmentSheetMode("create")
        setApartmentSheetTarget(null)
        setApartmentSheetOpen(true)
    }

    function openEditApartment(trigger?: HTMLElement) {
        apartmentSheetReturnFocusRef.current = trigger ?? null
        setApartmentSheetMode("edit")
        setApartmentSheetTarget(selectedApartment)
        setApartmentSheetOpen(true)
    }

    function handleSaveFilters() {
        workspace.actions.saveFilters()
        toast.success("Filter set saved locally.")
    }

    function openDetails(apartmentId: number) {
        setDetailsApartmentId(apartmentId)
        setDetailsOpen(true)
    }

    function handleRecenter() {
        if (!selectedApartment) return
        toast.success(`Centered on ${selectedApartment.addressInput}`)
    }

    function handleTogglePins() {
        setPinsVisible(current => !current)
        toast.success(pinsVisible ? "Pins hidden." : "Pins shown.")
    }

    // --- Loading / Error state UI (T5.2, T5.3) ---

    const isLoading =
        workspace.status === "idle" || workspace.status === "loading"
    const showError =
        workspace.error !== undefined && workspace.error.length > 0

    return (
        <ErrorBoundary faro={faro}>
            <SidebarProvider
                style={
                    {
                        "--sidebar-width": "15.5rem",
                        "--sidebar-width-mobile": "18rem",
                        "--header-height": "calc(var(--spacing) * 12)"
                    } as CSSProperties
                }
            >
                <AppSidebar
                    onApplyScoring={() => workspace.actions.refresh()}
                />
                <SidebarInset>
                    <SiteHeader />

                    {/* T5.3: Error banner */}
                    {showError && (
                        <ErrorBanner
                            message={workspace.error}
                            onDismiss={() => workspace.actions.clearError()}
                        />
                    )}

                    <QuickFilterBar
                        searchQuery={workspace.state.searchQuery}
                        onSearchQueryChange={handleSearchQueryChange}
                        sort={workspace.state.sort}
                        onSortChange={handleSortChange}
                        bedrooms={workspace.state.bedrooms}
                        onBedroomsChange={handleBedroomsChange}
                        priceRangeBounds={workspace.state.priceRangeBounds}
                        priceRange={workspace.state.priceRange}
                        onPriceRangeChange={handlePriceRangeChange}
                        selectedAmenities={workspace.state.selectedAmenities}
                        onAmenityToggle={handleAmenityToggle}
                        selectedTransitFilters={
                            workspace.state.selectedTransitFilters
                        }
                        onTransitToggle={handleTransitToggle}
                        selectedExclusionFilters={
                            workspace.state.selectedExclusionFilters
                        }
                        onExclusionToggle={handleExclusionToggle}
                        onSaveFilters={handleSaveFilters}
                    />

                    <div className="@container/main flex flex-1 flex-col gap-6 p-6 pt-6">
                        <div
                            ref={panelContainerRef}
                            className="@container/panels relative flex h-full w-full flex-1"
                        >
                            {isNarrowLayout ? (
                                <div className="flex h-full w-full flex-col gap-2">
                                    {mapExpanded && (
                                        <div className="min-h-0 flex-1">
                                            <MapViewport
                                                zoom={mapZoom}
                                                onZoomChange={setMapZoom}
                                                apartment={selectedApartment}
                                                apartments={
                                                    workspace.derived
                                                        .visibleApartments
                                                }
                                                onSelectApartment={
                                                    handleSelectApartment
                                                }
                                                pinsVisible={pinsVisible}
                                                onTogglePins={handleTogglePins}
                                                onRecenter={handleRecenter}
                                                compareSelectedIds={
                                                    normalizedCompareSelectedIds
                                                }
                                                onCompareAdd={id => {
                                                    setCompareSelectedIds(
                                                        prev =>
                                                            prev.length < 3 &&
                                                            !prev.includes(id)
                                                                ? [...prev, id]
                                                                : prev
                                                    )
                                                }}
                                                onCompareRemove={id => {
                                                    setCompareSelectedIds(
                                                        prev =>
                                                            prev.filter(
                                                                i => i !== id
                                                            )
                                                    )
                                                }}
                                                onOpenDetails={openDetails}
                                                selectedApartmentId={selectedId}
                                            />
                                        </div>
                                    )}
                                    <div className="flex items-center justify-center">
                                        <Button
                                            variant="outline"
                                            size="sm"
                                            onClick={() =>
                                                setMapExpanded(prev => !prev)
                                            }
                                        >
                                            {mapExpanded
                                                ? "Hide Map"
                                                : "Show Map"}
                                        </Button>
                                    </div>
                                    <div
                                        className={
                                            mapExpanded
                                                ? "min-h-0 flex-1"
                                                : "flex-1"
                                        }
                                    >
                                        <ApartmentDataTable
                                            data={
                                                workspace.derived
                                                    .visibleApartments
                                            }
                                            selectedId={activeSelectedId}
                                            compareSelectedIds={
                                                normalizedCompareSelectedIds
                                            }
                                            canCompare={canCompare}
                                            onCompareSelectedIdsChange={
                                                handleCompareSelectedIdsChange
                                            }
                                            onSelect={handleSelectApartment}
                                            onCompare={() => {
                                                setCompareOpen(true)
                                            }}
                                            onAddApartment={openAddApartment}
                                            onEditApartment={openEditApartment}
                                            canEditApartment={Boolean(
                                                selectedApartment
                                            )}
                                            onOpenDetails={openDetails}
                                            pagination={clampedPagination}
                                            onPaginationChange={
                                                setTablePagination
                                            }
                                            totalListings={
                                                workspace.derived
                                                    .filteredApartments.length
                                            }
                                            medianRent={
                                                workspace.derived
                                                    .filteredApartments.length >
                                                0
                                                    ? formatRent(
                                                          workspace.derived
                                                              .medianRent
                                                      )
                                                    : "—"
                                            }
                                            bestScore={
                                                workspace.derived
                                                    .filteredApartments.length >
                                                0
                                                    ? Math.max(
                                                          ...workspace.derived.filteredApartments.map(
                                                              a =>
                                                                  a.finalDecisionScore ??
                                                                  a.searchFitScore ??
                                                                  0
                                                          )
                                                      )
                                                    : 0
                                            }
                                        />
                                    </div>
                                </div>
                            ) : (
                                <div className="flex h-full w-full flex-col">
                                    {!isLoading && (
                                        <>
                                            <div className="min-h-0 flex-1">
                                                <MapViewport
                                                    zoom={mapZoom}
                                                    onZoomChange={setMapZoom}
                                                    apartment={
                                                        selectedApartment
                                                    }
                                                    apartments={
                                                        workspace.derived
                                                            .visibleApartments
                                                    }
                                                    onSelectApartment={
                                                        handleSelectApartment
                                                    }
                                                    pinsVisible={pinsVisible}
                                                    onTogglePins={
                                                        handleTogglePins
                                                    }
                                                    onRecenter={handleRecenter}
                                                    compareSelectedIds={
                                                        normalizedCompareSelectedIds
                                                    }
                                                    onCompareAdd={id => {
                                                        setCompareSelectedIds(
                                                            prev =>
                                                                prev.length <
                                                                    3 &&
                                                                !prev.includes(
                                                                    id
                                                                )
                                                                    ? [
                                                                          ...prev,
                                                                          id
                                                                      ]
                                                                    : prev
                                                        )
                                                        pushFlowEvent({
                                                            event_name:
                                                                "compare_set_changed",
                                                            flow_name:
                                                                "workspace_interaction",
                                                            outcome: "success",
                                                            context:
                                                                "surface: map_popup",
                                                            request_id:
                                                                generateRequestId()
                                                        })
                                                    }}
                                                    onCompareRemove={id => {
                                                        setCompareSelectedIds(
                                                            prev =>
                                                                prev.filter(
                                                                    i =>
                                                                        i !== id
                                                                )
                                                        )
                                                        pushFlowEvent({
                                                            event_name:
                                                                "compare_set_removed",
                                                            flow_name:
                                                                "workspace_interaction",
                                                            outcome: "success",
                                                            context:
                                                                "surface: map_popup",
                                                            request_id:
                                                                generateRequestId()
                                                        })
                                                    }}
                                                    onOpenDetails={openDetails}
                                                    selectedApartmentId={
                                                        selectedId
                                                    }
                                                />
                                            </div>
                                            <div>
                                                <ApartmentDataTable
                                                    data={
                                                        workspace.derived
                                                            .visibleApartments
                                                    }
                                                    selectedId={
                                                        activeSelectedId
                                                    }
                                                    compareSelectedIds={
                                                        normalizedCompareSelectedIds
                                                    }
                                                    canCompare={canCompare}
                                                    onCompareSelectedIdsChange={
                                                        handleCompareSelectedIdsChange
                                                    }
                                                    onSelect={
                                                        handleSelectApartment
                                                    }
                                                    onCompare={() => {
                                                        setCompareOpen(true)
                                                        pushFlowEvent({
                                                            event_name:
                                                                "compare_mode_entered",
                                                            flow_name:
                                                                "workspace_interaction",
                                                            outcome: "success",
                                                            context: `compare_count: ${normalizedCompareSelectedIds.length}`,
                                                            request_id:
                                                                generateRequestId()
                                                        })
                                                    }}
                                                    onAddApartment={
                                                        openAddApartment
                                                    }
                                                    onEditApartment={
                                                        openEditApartment
                                                    }
                                                    canEditApartment={Boolean(
                                                        selectedApartment
                                                    )}
                                                    onOpenDetails={openDetails}
                                                    pagination={
                                                        clampedPagination
                                                    }
                                                    onPaginationChange={
                                                        setTablePagination
                                                    }
                                                    totalListings={
                                                        workspace.derived
                                                            .filteredApartments
                                                            .length
                                                    }
                                                    medianRent={
                                                        workspace.derived
                                                            .filteredApartments
                                                            .length > 0
                                                            ? formatRent(
                                                                  workspace
                                                                      .derived
                                                                      .medianRent
                                                              )
                                                            : "—"
                                                    }
                                                    bestScore={
                                                        workspace.derived
                                                            .filteredApartments
                                                            .length > 0
                                                            ? Math.max(
                                                                  ...workspace.derived.filteredApartments.map(
                                                                      a =>
                                                                          a.finalDecisionScore ??
                                                                          a.searchFitScore ??
                                                                          0
                                                                  )
                                                              )
                                                            : 0
                                                    }
                                                />
                                            </div>
                                        </>
                                    )}

                                    {isLoading && (
                                        <div className="flex h-full w-full items-center justify-center bg-background/80">
                                            <LoadingBanner />
                                        </div>
                                    )}
                                </div>
                            )}
                        </div>
                    </div>
                    <CompareSheet
                        open={compareOpen}
                        onOpenChange={handleCompareOpenChange}
                        apartments={compareApartments}
                        onSelectApartment={handleSelectApartment}
                    />
                    <ApartmentDetailsDialog
                        open={detailsOpen}
                        apartment={detailsApartment}
                        onOpenChange={setDetailsOpen}
                        onDeleted={() => {
                            workspace.actions.refresh()
                        }}
                    />
                    <AddApartmentSheet
                        open={apartmentSheetOpen}
                        mode={apartmentSheetMode}
                        apartment={apartmentSheetTarget}
                        existingAddresses={apartmentList.map(item => ({
                            id: item.id,
                            address: item.addressInput
                        }))}
                        onOpenChange={handleApartmentSheetOpenChange}
                        onSaveApartment={handleSaveApartment}
                        onRefreshComplete={() => workspace.actions.refresh()}
                    />
                </SidebarInset>
            </SidebarProvider>
        </ErrorBoundary>
    )
}

export default App
