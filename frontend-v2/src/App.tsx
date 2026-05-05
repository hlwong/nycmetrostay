import { type CSSProperties, useMemo, useRef, useState } from "react"
import { toast } from "sonner"
import { ApartmentDataTable } from "@/components/apartment-data-table"
import { AppSidebar } from "@/components/app-sidebar"
import { MapViewport } from "@/components/map/MapViewport"
import { SectionCards } from "@/components/section-cards"
import { SiteHeader } from "@/components/site-header"
import { Collapsible } from "@/components/ui/collapsible"
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar"
import { AddApartmentSheet } from "@/components/workspace/AddApartmentSheet"
import { ApartmentDetailsDialog } from "@/components/workspace/ApartmentDetailsDialog"
import { CompareSheet } from "@/components/workspace/CompareSheet"
import { initialApartments } from "@/data/mock-apartments"
import { useWorkspaceFilters } from "@/hooks/useWorkspaceFilters"
import type { Apartment, ApartmentInput } from "@/types"

function formatRent(value: number) {
    return new Intl.NumberFormat("en-US", {
        style: "currency",
        currency: "USD",
        maximumFractionDigits: 0
    }).format(value)
}

function uniqueApartments(apartments: Apartment[]) {
    return Array.from(new Map(apartments.map(a => [a.id, a])).values())
}

function limitCompareSelection(ids: string[]) {
    return Array.from(new Set(ids)).slice(-3)
}

function App() {
    const workspace = useWorkspaceFilters(initialApartments)

    const [apartments, setApartments] = useState(initialApartments)
    const [selectedId, setSelectedId] = useState<string | null>(
        initialApartments[0].id
    )
    const [compareOpen, setCompareOpen] = useState(false)
    const [detailsOpen, setDetailsOpen] = useState(false)
    const [detailsApartmentId, setDetailsApartmentId] = useState<string | null>(
        null
    )
    const [apartmentSheetOpen, setApartmentSheetOpen] = useState(false)
    const [apartmentSheetMode, setApartmentSheetMode] = useState<
        "create" | "edit" | "view"
    >("create")
    const [apartmentSheetTarget, setApartmentSheetTarget] =
        useState<Apartment | null>(null)
    const apartmentSheetReturnFocusRef = useRef<HTMLElement | null>(null)
    const [tableDockOpen, setTableDockOpen] = useState(true)
    const [compareSelectedIds, setCompareSelectedIds] = useState<string[]>([])
    const [pinsVisible, setPinsVisible] = useState(true)
    const [mapFocusMode, setMapFocusMode] = useState<"selected" | "filtered">(
        "selected"
    )
    const [tablePagination, setTablePagination] = useState({
        pageIndex: 0,
        pageSize: 5
    })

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

    const selectedApartment =
        workspace.derived.visibleApartments.find(a => a.id === selectedId) ??
        workspace.derived.visibleApartments[0] ??
        apartments[0]

    const activeSelectedId = workspace.derived.visibleApartments.some(
        a => a.id === selectedId
    )
        ? selectedId
        : selectedApartment.id

    const normalizedCompareSelectedIds = useMemo(
        () => limitCompareSelection(compareSelectedIds),
        [compareSelectedIds]
    )

    const compareApartments = uniqueApartments([
        selectedApartment,
        ...workspace.derived.visibleApartments.filter(a =>
            normalizedCompareSelectedIds.includes(a.id)
        )
    ]).slice(0, 3)
    const canCompare = normalizedCompareSelectedIds.length >= 2
    const detailsApartment =
        apartments.find(a => a.id === detailsApartmentId) ?? selectedApartment

    // --- UI handler wrappers (dispatch + map focus mode) ---

    function handleSearchQueryChange(value: string) {
        workspace.actions.setSearchQuery(value)
        setMapFocusMode("filtered")
    }

    function handleBedroomsChange(value: "all" | "studio" | "1br" | "2br") {
        workspace.actions.setBedrooms(value)
        setMapFocusMode("filtered")
    }

    function handlePriceRangeChange(value: [number, number]) {
        workspace.actions.setPriceRange(value)
        setMapFocusMode("filtered")
    }

    function handleSortChange(value: string) {
        workspace.actions.setSort(
            value as "featured" | "price-low" | "price-high" | "score"
        )
        setMapFocusMode("filtered")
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
        setMapFocusMode("filtered")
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
        setMapFocusMode("filtered")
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
        setMapFocusMode("filtered")
    }

    function handleCompareSelectedIdsChange(ids: string[]) {
        setCompareSelectedIds(limitCompareSelection(ids))
    }

    // --- Apartment CRUD handlers ---

    function handleSaveApartment(apartment: ApartmentInput) {
        const normalizedAddress = apartment.address.trim().toLowerCase()
        const duplicate = apartments.some(current => {
            if (current.id === apartment.id) return false
            return current.address.trim().toLowerCase() === normalizedAddress
        })

        if (duplicate) {
            toast.error("That address already exists in the list.")
            return
        }

        const baseApartment =
            apartmentSheetMode === "edit" ? apartmentSheetTarget : null
        const nextApartment: Apartment = {
            id:
                apartment.id ??
                `${apartment.address
                    .toLowerCase()
                    .replace(/[^a-z0-9]+/g, "-")
                    .replace(/^-+|-+$/g, "")}-${Date.now().toString(36)}`,
            address: apartment.address,
            neighborhood: apartment.neighborhood,
            rent: apartment.rent,
            beds: apartment.beds,
            baths: apartment.baths,
            sqft: apartment.sqft,
            score: apartment.score,
            status: apartment.status,
            transit: apartment.transit,
            note: apartment.note,
            amenities: apartment.amenities,
            selected: apartment.selected,
            lat: baseApartment?.lat ?? 40.7306,
            lng: baseApartment?.lng ?? -73.9967
        }

        setApartments(current => {
            if (apartment.id) {
                return current.map(item =>
                    item.id === apartment.id ? nextApartment : item
                )
            }
            return [nextApartment, ...current]
        })

        if (apartment.selected) {
            setSelectedId(nextApartment.id)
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

    function openViewMode(apartmentId: string) {
        const apartment = apartments.find(a => a.id === apartmentId)
        if (!apartment) return
        setApartmentSheetTarget(apartment)
        setApartmentSheetMode("view")
        setApartmentSheetOpen(true)
    }

    function openDetails(apartmentId: string) {
        setDetailsApartmentId(apartmentId)
        setDetailsOpen(true)
    }

    function handleRecenter() {
        setMapFocusMode("selected")
        toast.success(`Centered on ${selectedApartment.address}`)
    }

    function handleTogglePins() {
        setPinsVisible(current => !current)
        toast.success(pinsVisible ? "Pins hidden." : "Pins shown.")
    }

    return (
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
                searchQuery={workspace.state.searchQuery}
                onSearchQueryChange={handleSearchQueryChange}
                bedrooms={workspace.state.bedrooms}
                onBedroomsChange={handleBedroomsChange}
                priceRangeBounds={workspace.state.priceRangeBounds}
                priceRange={workspace.state.priceRange}
                onPriceRangeChange={handlePriceRangeChange}
                sort={workspace.state.sort}
                onSortChange={handleSortChange}
                selectedAmenities={workspace.state.selectedAmenities}
                onAmenityToggle={handleAmenityToggle}
                selectedTransitFilters={workspace.state.selectedTransitFilters}
                onTransitToggle={handleTransitToggle}
                selectedExclusionFilters={
                    workspace.state.selectedExclusionFilters
                }
                onExclusionToggle={handleExclusionToggle}
                onSaveFilters={handleSaveFilters}
            />
            <SidebarInset>
                <SiteHeader
                    totalListings={workspace.derived.filteredApartments.length}
                />
                <div className="flex flex-1 flex-col gap-6 p-6 pt-6 @container/main">
                    <SectionCards
                        totalListings={
                            workspace.derived.filteredApartments.length
                        }
                        medianRent={
                            workspace.derived.filteredApartments.length > 0
                                ? formatRent(workspace.derived.medianRent)
                                : "—"
                        }
                        bestScore={
                            workspace.derived.filteredApartments.length > 0
                                ? Math.max(
                                      ...workspace.derived.filteredApartments.map(
                                          a => a.score
                                      )
                                  )
                                : 0
                        }
                        selectedApartment={selectedApartment.address}
                    />

                    <div className="relative flex-1 min-h-[46rem]">
                        <MapViewport
                            apartment={selectedApartment}
                            apartments={workspace.derived.visibleApartments}
                            onSelectApartment={setSelectedId}
                            pinsVisible={pinsVisible}
                            onTogglePins={handleTogglePins}
                            onRecenter={handleRecenter}
                            mapFocusLabel={
                                mapFocusMode === "selected"
                                    ? "Active"
                                    : "Filtered view"
                            }
                            compareSelectedIds={normalizedCompareSelectedIds}
                            onCompareAdd={id =>
                                setCompareSelectedIds(prev =>
                                    prev.length < 3 && !prev.includes(id)
                                        ? [...prev, id]
                                        : prev
                                )
                            }
                            onOpenViewMode={openViewMode}
                            selectedApartmentId={selectedId}
                        />
                        <div className="absolute inset-x-4 bottom-4 z-20 lg:left-auto lg:right-4 lg:w-[min(44rem,calc(100%-2rem))]">
                            <Collapsible
                                open={tableDockOpen}
                                onOpenChange={setTableDockOpen}
                            >
                                <ApartmentDataTable
                                    data={workspace.derived.visibleApartments}
                                    selectedId={activeSelectedId}
                                    compareSelectedIds={
                                        normalizedCompareSelectedIds
                                    }
                                    canCompare={canCompare}
                                    onCompareSelectedIdsChange={
                                        handleCompareSelectedIdsChange
                                    }
                                    onSelect={setSelectedId}
                                    onCompare={() => setCompareOpen(true)}
                                    onAddApartment={openAddApartment}
                                    onEditApartment={openEditApartment}
                                    canEditApartment={Boolean(
                                        selectedApartment
                                    )}
                                    onOpenDetails={openDetails}
                                    dockOpen={tableDockOpen}
                                    pagination={clampedPagination}
                                    onPaginationChange={setTablePagination}
                                />
                            </Collapsible>
                        </div>
                    </div>
                </div>
                <CompareSheet
                    open={compareOpen}
                    onOpenChange={setCompareOpen}
                    apartments={compareApartments}
                    onSelectApartment={setSelectedId}
                />
                <ApartmentDetailsDialog
                    open={detailsOpen}
                    apartment={detailsApartment}
                    onOpenChange={setDetailsOpen}
                    onFocusApartment={id => {
                        setSelectedId(id)
                        setDetailsOpen(false)
                    }}
                />
                <AddApartmentSheet
                    open={apartmentSheetOpen}
                    mode={apartmentSheetMode}
                    apartment={apartmentSheetTarget}
                    existingAddresses={apartments.map(item => ({
                        id: item.id,
                        address: item.address
                    }))}
                    onOpenChange={handleApartmentSheetOpenChange}
                    onSaveApartment={handleSaveApartment}
                />
            </SidebarInset>
        </SidebarProvider>
    )
}

export default App
