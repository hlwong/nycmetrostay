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
import { generateMockNearbyPOIs } from "@/components/map/mock-poi-data"
import type {
    Apartment,
    ApartmentInput,
    BedroomFilter,
    SortFilter
} from "@/types"

const initialApartments: Apartment[] = [
    {
        id: "uws-201",
        address: "201 W 72nd St",
        neighborhood: "Upper West Side",
        rent: 4650,
        beds: "1 bed",
        baths: "1 bath",
        sqft: 720,
        score: 94,
        status: "Top match",
        transit: "4 min to 72 St",
        note: "Doorman line with fast daylight and a clean one-bedroom layout.",
        amenities: ["Doorman", "Laundry", "Pets", "Elevator"],
        lat: 40.7789,
        lng: -73.9815,
        nearbyPOIs: generateMockNearbyPOIs(40.7789, -73.9815)
    },
    {
        id: "bk-118",
        address: "118 Wythe Ave",
        neighborhood: "Williamsburg",
        rent: 3980,
        beds: "Studio",
        baths: "1 bath",
        sqft: 560,
        score: 89,
        status: "Good value",
        transit: "7 min to Bedford Ave",
        note: "Compact but well-finished loft-style studio with skyline exposure.",
        amenities: ["Gym", "Roof deck", "Pets", "Package room"],
        lat: 40.7215,
        lng: -73.9633,
        nearbyPOIs: generateMockNearbyPOIs(40.7215, -73.9633)
    },
    {
        id: "ast-44",
        address: "44-12 23rd St",
        neighborhood: "Astoria",
        rent: 3310,
        beds: "1 bed",
        baths: "1 bath",
        sqft: 640,
        score: 86,
        status: "Fast move",
        transit: "6 min to N/W",
        note: "A calmer outer-borough option with more space and lower monthly burn.",
        amenities: ["Dishwasher", "Laundry", "Elevator", "Bike room"],
        lat: 40.7531,
        lng: -73.9296,
        nearbyPOIs: generateMockNearbyPOIs(40.7531, -73.9296)
    },
    {
        id: "lic-27",
        address: "27-17 42nd Rd",
        neighborhood: "Long Island City",
        rent: 5125,
        beds: "2 bed",
        baths: "2 bath",
        sqft: 940,
        score: 92,
        status: "Shared option",
        transit: "8 min to Court Sq",
        note: "Best for comparing a two-bedroom share against a higher-rent solo plan.",
        amenities: ["Concierge", "Laundry", "Terrace", "Storage"],
        lat: 40.7512,
        lng: -73.9402,
        nearbyPOIs: generateMockNearbyPOIs(40.7512, -73.9402)
    },
    {
        id: "ev-92",
        address: "92 E 7th St",
        neighborhood: "East Village",
        rent: 4285,
        beds: "1 bed",
        baths: "1 bath",
        sqft: 590,
        score: 90,
        status: "Walkable",
        transit: "5 min to Astor Pl",
        note: "Good walk-up alternative with better street texture and nightlife access.",
        amenities: ["Laundry", "Pets", "Virtual doorman", "Storage"],
        lat: 40.7265,
        lng: -73.9841,
        nearbyPOIs: generateMockNearbyPOIs(40.7265, -73.9841)
    },
    {
        id: "hle-85",
        address: "85 St Nicholas Ave",
        neighborhood: "Harlem",
        rent: 2400,
        beds: "Studio",
        baths: "1 bath",
        sqft: 420,
        score: 15,
        status: "Budget",
        transit: "5 min to 125 St",
        note: "A starter option in a transitional block — high potential but needs work.",
        amenities: ["Laundry"],
        lat: 40.8087,
        lng: -73.9524,
        nearbyPOIs: generateMockNearbyPOIs(40.8087, -73.9524)
    },
    {
        id: "bx-321",
        address: "321 Grand Concourse",
        neighborhood: "Bronx",
        rent: 1900,
        beds: "1 bed",
        baths: "1 bath",
        sqft: 680,
        score: 35,
        status: "Growing area",
        transit: "3 min to 167 St",
        note: "Under-renovation pre-war with new appliances. Keep an eye on the area.",
        amenities: ["Elevator", "Laundry"],
        lat: 40.8343,
        lng: -73.9223,
        nearbyPOIs: generateMockNearbyPOIs(40.8343, -73.9223)
    },
    {
        id: "bk-455",
        address: "455 Nostrand Ave",
        neighborhood: "Bedford-Stuyvesant",
        rent: 2800,
        beds: "1 bed",
        baths: "1 bath",
        sqft: 580,
        score: 55,
        status: "Up-and-coming",
        transit: "4 min to Nostrand Ave",
        note: "Solid brownstone unit with good transit access and rising neighborhood scores.",
        amenities: ["Laundry", "Pets"],
        lat: 40.6825,
        lng: -73.9502,
        nearbyPOIs: generateMockNearbyPOIs(40.6825, -73.9502)
    },
    {
        id: "uq-31",
        address: "31-25 34th St",
        neighborhood: "Astoria",
        rent: 3500,
        beds: "2 bed",
        baths: "1 bath",
        sqft: 780,
        score: 75,
        status: "Solid find",
        transit: "2 min to 36 Ave",
        note: "Decent two-bedroom in a quiet pocket of Astoria. Good value for the space.",
        amenities: ["Laundry", "Dishwasher", "Gym"],
        lat: 40.7587,
        lng: -73.9208,
        nearbyPOIs: generateMockNearbyPOIs(40.7587, -73.9208)
    }
]

function formatRent(value: number) {
    return new Intl.NumberFormat("en-US", {
        style: "currency",
        currency: "USD",
        maximumFractionDigits: 0
    }).format(value)
}

function getMedianRent(data: Apartment[]) {
    const sorted = [...data].sort((a, b) => a.rent - b.rent)
    return sorted[Math.floor(sorted.length / 2)]?.rent ?? 0
}

function getPriceBounds(data: Apartment[]) {
    const rents = data.map(apartment => apartment.rent)
    const min = Math.floor(Math.min(...rents) / 100) * 100
    const max = Math.ceil(Math.max(...rents) / 100) * 100

    return [min, max] as [number, number]
}

function matchesBedrooms(apartment: Apartment, filter: BedroomFilter) {
    const bedrooms = apartment.beds.toLowerCase()

    switch (filter) {
        case "studio":
            return bedrooms.includes("studio")
        case "1br":
            return bedrooms.includes("1")
        case "2br":
            return bedrooms.includes("2")
        default:
            return true
    }
}

function sortApartments(data: Apartment[], sort: SortFilter) {
    const sorted = [...data]

    switch (sort) {
        case "price-low":
            return sorted.sort((a, b) => a.rent - b.rent)
        case "price-high":
            return sorted.sort((a, b) => b.rent - a.rent)
        case "score":
            return sorted.sort((a, b) => b.score - a.score)
        default:
            return sorted
    }
}

function uniqueApartments(apartments: Apartment[]) {
    return Array.from(
        new Map(apartments.map(apartment => [apartment.id, apartment])).values()
    )
}

function limitCompareSelection(ids: string[]) {
    return Array.from(new Set(ids)).slice(-3)
}

function clampPriceRange(range: [number, number], bounds: [number, number]) {
    const lower = Math.min(Math.max(range[0], bounds[0]), bounds[1])
    const upper = Math.min(Math.max(range[1], bounds[0]), bounds[1])

    return (lower <= upper ? [lower, upper] : [upper, lower]) as [
        number,
        number
    ]
}

const FILTER_STORAGE_KEY = "frontend-v2:workspace-filters"

type SavedWorkspaceFilters = {
    searchQuery: string
    bedrooms: BedroomFilter
    priceRange: [number, number]
    sort: SortFilter
    selectedAmenities: string[]
    selectedTransitFilters: string[]
    selectedExclusionFilters: string[]
}

function normalizeText(value: string) {
    return value.trim().toLowerCase()
}

function matchesSearch(apartment: Apartment, query: string) {
    const normalizedQuery = normalizeText(query)
    if (!normalizedQuery) {
        return true
    }

    return [
        apartment.address,
        apartment.neighborhood,
        apartment.transit,
        apartment.status,
        apartment.note,
        apartment.amenities.join(" ")
    ]
        .join(" ")
        .toLowerCase()
        .includes(normalizedQuery)
}

function matchesAmenities(apartment: Apartment, selectedAmenities: string[]) {
    return selectedAmenities.every(amenity =>
        apartment.amenities.some(
            item => normalizeText(item) === normalizeText(amenity)
        )
    )
}

function parseTransitMinutes(transit: string) {
    const match = transit.match(/(\d+)\s*min/i)
    return match ? Number(match[1]) : Number.POSITIVE_INFINITY
}

function matchesTransitFilters(
    apartment: Apartment,
    selectedTransitFilters: string[]
) {
    return selectedTransitFilters.every(filter => {
        switch (filter) {
            case "Under 10 min to subway":
                return parseTransitMinutes(apartment.transit) <= 10
            case "Walkable neighborhood":
                return (
                    /walk/i.test(apartment.transit) ||
                    /walk/i.test(apartment.note)
                )
            case "Express access":
                return (
                    /express/i.test(apartment.transit) ||
                    /express/i.test(apartment.note)
                )
            default:
                return true
        }
    })
}

function matchesExclusionFilters(
    apartment: Apartment,
    selectedExclusionFilters: string[]
) {
    return selectedExclusionFilters.every(filter => {
        switch (filter) {
            case "Walk-ups":
                return apartment.amenities.some(
                    amenity => normalizeText(amenity) === "doorman"
                )
            case "No fee only":
                return (
                    /no fee/i.test(apartment.note) ||
                    /no fee/i.test(apartment.status)
                )
            case "Short lease":
                return /short lease/i.test(apartment.note)
            case "Pets required":
                return apartment.amenities.some(
                    amenity => normalizeText(amenity) === "pets"
                )
            default:
                return true
        }
    })
}

function readSavedWorkspaceFilters(
    defaultPriceRange: [number, number]
): SavedWorkspaceFilters {
    if (typeof window === "undefined") {
        return {
            searchQuery: "",
            bedrooms: "all",
            priceRange: defaultPriceRange,
            sort: "featured",
            selectedAmenities: [],
            selectedTransitFilters: [],
            selectedExclusionFilters: []
        }
    }

    try {
        const raw = window.localStorage.getItem(FILTER_STORAGE_KEY)
        if (!raw) {
            throw new Error("missing workspace filters")
        }

        const parsed = JSON.parse(raw) as Partial<SavedWorkspaceFilters>
        return {
            searchQuery:
                typeof parsed.searchQuery === "string"
                    ? parsed.searchQuery
                    : "",
            bedrooms:
                parsed.bedrooms === "all" ||
                parsed.bedrooms === "studio" ||
                parsed.bedrooms === "1br" ||
                parsed.bedrooms === "2br"
                    ? parsed.bedrooms
                    : "all",
            priceRange:
                Array.isArray(parsed.priceRange) &&
                parsed.priceRange.length === 2
                    ? clampPriceRange(
                          [
                              Number(parsed.priceRange[0]),
                              Number(parsed.priceRange[1])
                          ] as [number, number],
                          defaultPriceRange
                      )
                    : defaultPriceRange,
            sort:
                parsed.sort === "featured" ||
                parsed.sort === "price-low" ||
                parsed.sort === "price-high" ||
                parsed.sort === "score"
                    ? parsed.sort
                    : "featured",
            selectedAmenities: Array.isArray(parsed.selectedAmenities)
                ? parsed.selectedAmenities
                : [],
            selectedTransitFilters: Array.isArray(parsed.selectedTransitFilters)
                ? parsed.selectedTransitFilters
                : [],
            selectedExclusionFilters: Array.isArray(
                parsed.selectedExclusionFilters
            )
                ? parsed.selectedExclusionFilters
                : []
        }
    } catch {
        return {
            searchQuery: "",
            bedrooms: "all",
            priceRange: defaultPriceRange,
            sort: "featured",
            selectedAmenities: [],
            selectedTransitFilters: [],
            selectedExclusionFilters: []
        }
    }
}

function saveWorkspaceFilters(filters: SavedWorkspaceFilters) {
    if (typeof window === "undefined") {
        return
    }

    window.localStorage.setItem(FILTER_STORAGE_KEY, JSON.stringify(filters))
}

function App() {
    const priceRangeBounds = useMemo(
        () => getPriceBounds(initialApartments),
        []
    )
    const savedFilters = useMemo(
        () => readSavedWorkspaceFilters(priceRangeBounds),
        [priceRangeBounds]
    )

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
    const [searchQuery, setSearchQuery] = useState(savedFilters.searchQuery)
    const [bedrooms, setBedrooms] = useState<BedroomFilter>(
        savedFilters.bedrooms
    )
    const [sort, setSort] = useState<SortFilter>(savedFilters.sort)
    const [priceRange, setPriceRange] = useState<[number, number]>(
        savedFilters.priceRange
    )
    const [selectedAmenities, setSelectedAmenities] = useState<string[]>(
        savedFilters.selectedAmenities
    )
    const [selectedTransitFilters, setSelectedTransitFilters] = useState<
        string[]
    >(savedFilters.selectedTransitFilters)
    const [selectedExclusionFilters, setSelectedExclusionFilters] = useState<
        string[]
    >(savedFilters.selectedExclusionFilters)
    const [compareSelectedIds, setCompareSelectedIds] = useState<string[]>([])
    const [pinsVisible, setPinsVisible] = useState(true)
    const [mapFocusMode, setMapFocusMode] = useState<"selected" | "filtered">(
        "selected"
    )

    const filteredApartments = useMemo(
        () =>
            apartments.filter(
                apartment =>
                    matchesSearch(apartment, searchQuery) &&
                    matchesBedrooms(apartment, bedrooms) &&
                    (apartment.rent === 0 ||
                        (apartment.rent >= priceRange[0] &&
                            apartment.rent <= priceRange[1])) &&
                    matchesAmenities(apartment, selectedAmenities) &&
                    matchesTransitFilters(apartment, selectedTransitFilters) &&
                    matchesExclusionFilters(apartment, selectedExclusionFilters)
            ),
        [
            apartments,
            bedrooms,
            priceRange,
            searchQuery,
            selectedAmenities,
            selectedExclusionFilters,
            selectedTransitFilters
        ]
    )

    const visibleApartments = useMemo(
        () => sortApartments(filteredApartments, sort),
        [filteredApartments, sort]
    )

    const selectedApartment =
        visibleApartments.find(apartment => apartment.id === selectedId) ??
        visibleApartments[0] ??
        apartments[0]
    const activeSelectedId = visibleApartments.some(
        apartment => apartment.id === selectedId
    )
        ? selectedId
        : selectedApartment.id

    const normalizedCompareSelectedIds = useMemo(
        () => limitCompareSelection(compareSelectedIds),
        [compareSelectedIds]
    )

    const compareApartments = uniqueApartments([
        selectedApartment,
        ...visibleApartments.filter(apartment =>
            normalizedCompareSelectedIds.includes(apartment.id)
        )
    ]).slice(0, 3)
    const canCompare = normalizedCompareSelectedIds.length >= 2
    const detailsApartment =
        apartments.find(apartment => apartment.id === detailsApartmentId) ??
        selectedApartment

    const medianRent = getMedianRent(filteredApartments)

    function handleSaveApartment(apartment: ApartmentInput) {
        const normalizedAddress = normalizeText(apartment.address)
        const duplicate = apartments.some(current => {
            if (current.id === apartment.id) {
                return false
            }

            return normalizeText(current.address) === normalizedAddress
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
                window.setTimeout(() => {
                    trigger.focus()
                }, 0)
            }
        }
    }

    function handleSaveFilters() {
        saveWorkspaceFilters({
            searchQuery,
            bedrooms,
            priceRange,
            sort,
            selectedAmenities,
            selectedTransitFilters,
            selectedExclusionFilters
        })
        toast.success("Filter set saved locally.")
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

    function handleSearchQueryChange(value: string) {
        setSearchQuery(value)
        setMapFocusMode("filtered")
    }

    function handleBedroomsChange(value: BedroomFilter) {
        setBedrooms(value)
        setMapFocusMode("filtered")
    }

    function handlePriceRangeChange(value: [number, number]) {
        setPriceRange(value)
        setMapFocusMode("filtered")
    }

    function handleSortChange(value: SortFilter) {
        setSort(value)
        setMapFocusMode("filtered")
    }

    function handleAmenityToggle(value: string, checked: boolean) {
        setSelectedAmenities(current =>
            checked
                ? Array.from(new Set([...current, value]))
                : current.filter(item => item !== value)
        )
        setMapFocusMode("filtered")
    }

    function handleTransitToggle(value: string, checked: boolean) {
        setSelectedTransitFilters(current =>
            checked
                ? Array.from(new Set([...current, value]))
                : current.filter(item => item !== value)
        )
        setMapFocusMode("filtered")
    }

    function handleExclusionToggle(value: string, checked: boolean) {
        setSelectedExclusionFilters(current =>
            checked
                ? Array.from(new Set([...current, value]))
                : current.filter(item => item !== value)
        )
        setMapFocusMode("filtered")
    }

    function handleCompareSelectedIdsChange(ids: string[]) {
        setCompareSelectedIds(limitCompareSelection(ids))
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
                searchQuery={searchQuery}
                onSearchQueryChange={handleSearchQueryChange}
                bedrooms={bedrooms}
                onBedroomsChange={handleBedroomsChange}
                priceRangeBounds={priceRangeBounds}
                priceRange={priceRange}
                onPriceRangeChange={handlePriceRangeChange}
                sort={sort}
                onSortChange={handleSortChange}
                selectedAmenities={selectedAmenities}
                onAmenityToggle={handleAmenityToggle}
                selectedTransitFilters={selectedTransitFilters}
                onTransitToggle={handleTransitToggle}
                selectedExclusionFilters={selectedExclusionFilters}
                onExclusionToggle={handleExclusionToggle}
                onSaveFilters={handleSaveFilters}
            />
            <SidebarInset>
                <SiteHeader
                    totalListings={filteredApartments.length}
                />
                <div className="flex flex-1 flex-col gap-6 p-6 pt-6 @container/main">
                    <SectionCards
                        totalListings={filteredApartments.length}
                        medianRent={
                            filteredApartments.length > 0
                                ? formatRent(medianRent)
                                : "—"
                        }
                        bestScore={
                            filteredApartments.length > 0
                                ? Math.max(
                                      ...filteredApartments.map(
                                          apartment => apartment.score
                                      )
                                  )
                                : 0
                        }
                        selectedApartment={selectedApartment.address}
                    />

                    <div className="relative flex-1 min-h-[46rem]">
                        <MapViewport
                            apartment={selectedApartment}
                            apartments={visibleApartments}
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
                                    data={visibleApartments}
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
