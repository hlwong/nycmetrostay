import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { describe, expect, it, vi } from "vitest"
import { TooltipProvider } from "@/components/ui/tooltip"
import { createMockApartment } from "@/test-utils/mockApartment"
import { CompareSheet } from "./CompareSheet"

const apt1 = createMockApartment({
    id: 1,
    addressInput: "201 W 72nd St",
    addressNormalized: "201 West 72nd Street, Manhattan, New York, NY 10023",
    rent: 4650,
    bedrooms: 1,
    bathrooms: 1,
    squareFeet: 720,
    searchFitScore: 94,
    shortNote: "Great doorman building.",
    doorman: "yes",
    laundry: "in_unit",
    elevator: "no",
    dishwasher: "no"
})

const apt2 = createMockApartment({
    id: 2,
    addressInput: "118 Wythe Ave",
    addressNormalized: "118 Wythe Avenue, Brooklyn, New York, NY 11249",
    rent: 3980,
    bedrooms: 0,
    doorman: "no",
    laundry: "none",
    bathrooms: 1,
    squareFeet: 560,
    searchFitScore: 89,
    shortNote: "Trendy location.",
    elevator: "yes"
})

const apt3 = createMockApartment({
    id: 3,
    addressInput: "44-12 23rd St",
    addressNormalized: "44-12 23rd Street, Queens, New York, NY 11101",
    rent: 3310,
    bedrooms: 1,
    bathrooms: 1,
    squareFeet: 640,
    searchFitScore: 86,
    shortNote: "Quiet street.",
    laundry: "in_building"
})

describe("CompareSheet", () => {
    it("renders title and badges when open with apartments", () => {
        render(
            <TooltipProvider>
                <CompareSheet
                    open
                    onOpenChange={vi.fn()}
                    apartments={[apt1, apt2]}
                    onSelectApartment={vi.fn()}
                />
            </TooltipProvider>
        )
        expect(screen.getByText("Compare apartments")).toBeInTheDocument()
        expect(screen.getByText("2 apartments")).toBeInTheDocument()
        expect(screen.queryByText("Map linked")).not.toBeInTheDocument()
    })

    it("renders selected label for first apartment", () => {
        render(
            <TooltipProvider>
                <CompareSheet
                    open
                    onOpenChange={vi.fn()}
                    apartments={[apt1, apt2]}
                    onSelectApartment={vi.fn()}
                />
            </TooltipProvider>
        )
        expect(screen.getByText("Selected")).toBeInTheDocument()
        expect(screen.getByText("Alternative 1")).toBeInTheDocument()
    })

    it("renders 'Alternative 2' for third apartment", () => {
        render(
            <TooltipProvider>
                <CompareSheet
                    open
                    onOpenChange={vi.fn()}
                    apartments={[apt1, apt2, apt3]}
                    onSelectApartment={vi.fn()}
                />
            </TooltipProvider>
        )
        expect(screen.getByText("Alternative 2")).toBeInTheDocument()
    })

    it("renders apartment details for all compare items", () => {
        render(
            <TooltipProvider>
                <CompareSheet
                    open
                    onOpenChange={vi.fn()}
                    apartments={[apt1, apt2]}
                    onSelectApartment={vi.fn()}
                />
            </TooltipProvider>
        )
        expect(screen.getByText("201 W 72nd St")).toBeInTheDocument()
        expect(screen.getByText("118 Wythe Ave")).toBeInTheDocument()
        expect(screen.getByText("$4,650")).toBeInTheDocument()
        expect(screen.getAllByText("94").length).toBeGreaterThan(0)
    })

    it("caps at 3 apartments", () => {
        render(
            <TooltipProvider>
                <CompareSheet
                    open
                    onOpenChange={vi.fn()}
                    apartments={[apt1, apt2, apt3, apt1]}
                    onSelectApartment={vi.fn()}
                />
            </TooltipProvider>
        )
        expect(screen.getByText("3 apartments")).toBeInTheDocument()
    })

    it("calls onSelectApartment and closes on focus click", async () => {
        const onSelect = vi.fn()
        const onOpenChange = vi.fn()
        render(
            <TooltipProvider>
                <CompareSheet
                    open
                    onOpenChange={onOpenChange}
                    apartments={[apt2]}
                    onSelectApartment={onSelect}
                />
            </TooltipProvider>
        )
        const focusButtons = screen.getAllByText("Focus this apartment")
        await userEvent.click(focusButtons[0])

        expect(onSelect).toHaveBeenCalledWith(2)
        expect(onOpenChange).toHaveBeenCalledWith(false)
    })

    it("calls onOpenChange(false) when close clicked", async () => {
        const onOpenChange = vi.fn()
        render(
            <TooltipProvider>
                <CompareSheet
                    open
                    onOpenChange={onOpenChange}
                    apartments={[apt1]}
                    onSelectApartment={vi.fn()}
                />
            </TooltipProvider>
        )
        await userEvent.click(screen.getByText("Close"))
        expect(onOpenChange).toHaveBeenCalledWith(false)
    })

    it("renders features for each apartment", () => {
        render(
            <TooltipProvider>
                <CompareSheet
                    open
                    onOpenChange={vi.fn()}
                    apartments={[apt1, apt2]}
                    onSelectApartment={vi.fn()}
                />
            </TooltipProvider>
        )
        expect(screen.getByText("Doorman")).toBeInTheDocument()
        expect(screen.getByText("Laundry")).toBeInTheDocument()
        expect(screen.getByText("Elevator")).toBeInTheDocument()
        // Pets dropped (no backend field)
    })

    it("renders score badges for each apartment", () => {
        render(
            <TooltipProvider>
                <CompareSheet
                    open
                    onOpenChange={vi.fn()}
                    apartments={[apt1, apt2]}
                    onSelectApartment={vi.fn()}
                />
            </TooltipProvider>
        )
        expect(screen.getByText("94")).toBeInTheDocument()
        expect(screen.getByText("89")).toBeInTheDocument()
    })
})
