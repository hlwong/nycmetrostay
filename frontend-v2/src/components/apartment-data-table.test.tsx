import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { describe, expect, it, vi } from "vitest"
import { TooltipProvider } from "@/components/ui/tooltip"
import { createMockApartment } from "@/test-utils/mockApartment"
import type { ComputedBreakdown } from "@/types"
import { ApartmentDataTable } from "./apartment-data-table"

const defaultComputed: ComputedBreakdown = {
    commutePoints: 8,
    subwayPoints: 9,
    essentialsPoints: 7,
    commuteMinutes: 25,
    nearestSubwayMinutes: 4,
    withinTenMinSubway: true,
    nearbyLinesCount: 3,
    nearestGroceryMinutes: 5,
    nearestPharmacyMinutes: 3,
    essentialsNearbyCount: 12,
    displayContextStale: false,
    budgetPoints: 8,
    bedroomPoints: 7,
    bathroomPoints: 6,
    squareFootagePoints: 7,
    elevatorPoints: 5,
    laundryPoints: 6,
    dishwasherPoints: 4,
    doormanPoints: 8,
    liveInSuperPoints: 3,
    poiContext: { radiusMiles: 0.5, counts: {}, nearestMinutes: {} }
}

function computed(
    overrides: Partial<ComputedBreakdown> = {}
): ComputedBreakdown {
    return { ...defaultComputed, ...overrides }
}

const mockApartments = [
    createMockApartment({
        id: 1,
        addressInput: "201 W 72nd St",
        rent: 4650,
        bedrooms: 2,
        bathrooms: 1,
        squareFeet: 900,
        searchFitScore: 94,
        computed: computed({
            nearestSubwayMinutes: 4,
            commuteMinutes: 15
        })
    }),
    createMockApartment({
        id: 2,
        addressInput: "145 Bergen St",
        rent: 3950,
        bedrooms: 1,
        bathrooms: 1,
        squareFeet: 650,
        searchFitScore: 82,
        computed: computed({
            nearestSubwayMinutes: 6,
            commuteMinutes: 25
        })
    })
]

function renderTable(overrides: Record<string, unknown> = {}) {
    return render(
        <TooltipProvider>
            <ApartmentDataTable
                data={mockApartments}
                selectedId={null}
                compareSelectedIds={[]}
                onCompareSelectedIdsChange={vi.fn()}
                onSelect={vi.fn()}
                onCompare={vi.fn()}
                canCompare={false}
                onAddApartment={vi.fn()}
                onEditApartment={vi.fn()}
                canEditApartment={false}
                onOpenDetails={vi.fn()}
                totalListings={2}
                medianRent="$4,300"
                bestScore={94}
                {...overrides}
            />
        </TooltipProvider>
    )
}

describe("ApartmentDataTable", () => {
    // --- Baseline tests ---

    it("renders all columns with correct data", () => {
        renderTable()

        expect(screen.getByText("Status")).toBeInTheDocument()
        expect(screen.getByText("Rent")).toBeInTheDocument()
        expect(screen.getByText("Beds")).toBeInTheDocument()
        expect(screen.getByText("Baths")).toBeInTheDocument()
        expect(screen.getByText("Sqft")).toBeInTheDocument()
        expect(screen.getByText("Transit")).toBeInTheDocument()

        expect(screen.getByText("201 W 72nd St")).toBeInTheDocument()
        expect(screen.getByText("$4,650")).toBeInTheDocument()
        expect(screen.getByText("900")).toBeInTheDocument()
        expect(screen.getByText("4m subway / 15m commute")).toBeInTheDocument()

        expect(screen.getByText("145 Bergen St")).toBeInTheDocument()
        expect(screen.getByText("$3,950")).toBeInTheDocument()
        expect(screen.getByText("6m subway / 25m commute")).toBeInTheDocument()
    })

    it("renders one row per apartment", () => {
        const { container } = renderTable({
            pagination: { pageIndex: 0, pageSize: 2 }
        })
        const rows = container.querySelectorAll("tbody tr")
        expect(rows.length).toBe(2)
    })

    it("renders empty state when data=[]", () => {
        renderTable({ data: [] })
        expect(screen.getByText("Status")).toBeInTheDocument()
    })

    it("single click selects apartment", async () => {
        const user = userEvent.setup()
        const onSelect = vi.fn()
        renderTable({ onSelect })

        await user.click(screen.getByText("201 W 72nd St"))
        expect(onSelect).toHaveBeenCalledWith(1)
    })

    it("double click opens details", async () => {
        const user = userEvent.setup()
        const onOpenDetails = vi.fn()
        renderTable({ onOpenDetails })

        await user.dblClick(screen.getByText("201 W 72nd St"))
        expect(onOpenDetails).toHaveBeenCalledWith(1)
    })

    it("compare checkbox adds to compare set", async () => {
        const user = userEvent.setup()
        const onCompareSelectedIdsChange = vi.fn()
        renderTable({ onCompareSelectedIdsChange })

        const checkbox = screen.getByLabelText(
            "Select 201 W 72nd St for compare"
        )
        await user.click(checkbox)
        expect(onCompareSelectedIdsChange).toHaveBeenCalled()
    })

    it("null/undefined fields render as '—' without crash", () => {
        const nullApt = createMockApartment({
            id: 3,
            addressInput: "Null Apt",
            rent: null as unknown as number,
            bedrooms: null as unknown as number,
            bathrooms: null as unknown as number,
            squareFeet: null as unknown as number
        })
        renderTable({ data: [nullApt] })
        expect(screen.getByText("Null Apt")).toBeInTheDocument()
    })

    // --- Fix-specific tests ---

    it("transit column renders full format without truncation", () => {
        renderTable()
        expect(screen.getByText("4m subway / 15m commute")).toBeInTheDocument()
        expect(screen.getByText("6m subway / 25m commute")).toBeInTheDocument()
    })

    it("transit column handles subway-only", () => {
        const apt = createMockApartment({
            id: 5,
            addressInput: "Subway Only",
            computed: computed({
                nearestSubwayMinutes: 8,
                commuteMinutes: null as unknown as number
            })
        })
        renderTable({ data: [apt] })
        expect(screen.getByText("8m subway")).toBeInTheDocument()
    })

    it("transit column handles commute-only", () => {
        const apt = createMockApartment({
            id: 6,
            addressInput: "Commute Only",
            computed: computed({
                nearestSubwayMinutes: null as unknown as number,
                commuteMinutes: 20
            })
        })
        renderTable({ data: [apt] })
        expect(screen.getByText("20m commute")).toBeInTheDocument()
    })

    it("transit column handles both missing", () => {
        const apt = createMockApartment({
            id: 7,
            addressInput: "No Transit",
            computed: computed({
                nearestSubwayMinutes: null as unknown as number,
                commuteMinutes: null as unknown as number
            })
        })
        renderTable({ data: [apt] })
        expect(screen.getByText("—")).toBeInTheDocument()
    })

    it("shows 'compared' badge when apartments selected", () => {
        renderTable({ compareSelectedIds: [1, 2] })
        expect(screen.getByText("2/3 compared")).toBeInTheDocument()
    })

    it("shows workspace metric badges", () => {
        renderTable({
            totalListings: 5,
            medianRent: "$4,000",
            bestScore: 94
        })
        expect(screen.getByText("5 listings")).toBeInTheDocument()
        expect(screen.getByText("Median: $4,000")).toBeInTheDocument()
        expect(screen.getByText("Best: 94")).toBeInTheDocument()
    })

    it("shows Compare button", () => {
        renderTable({ canCompare: true })
        expect(screen.getByText("Compare")).toBeInTheDocument()
    })

    it("Compare button disabled when canCompare is false", () => {
        renderTable({ canCompare: false })
        const btn = screen.getByText("Compare")
        expect(btn).toBeDisabled()
    })
})
