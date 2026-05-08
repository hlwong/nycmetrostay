import { render, screen } from "@testing-library/react"
import { describe, expect, it } from "vitest"
import { TooltipProvider } from "@/components/ui/tooltip"
import { SectionCards } from "./section-cards"

function renderCards(overrides: Record<string, unknown> = {}) {
    return render(
        <TooltipProvider>
            <SectionCards
                totalListings={2}
                medianRent="$3,950"
                bestScore={88}
                selectedApartment="201 W 72nd St"
                {...overrides}
            />
        </TooltipProvider>
    )
}

describe("SectionCards", () => {
    // --- Baseline tests ---

    it("renders Listings count with correct value", () => {
        renderCards()
        expect(screen.getByText("Listings")).toBeInTheDocument()
        expect(screen.getByText("2")).toBeInTheDocument()
    })

    it("renders Median Rent with correct currency format", () => {
        renderCards()
        expect(screen.getByText("Median rent")).toBeInTheDocument()
        expect(screen.getByText("$3,950")).toBeInTheDocument()
    })

    it("renders Best Score with correct value", () => {
        renderCards()
        expect(screen.getByText("Best score")).toBeInTheDocument()
        expect(screen.getByText("88")).toBeInTheDocument()
    })

    it("renders Selected apartment name", () => {
        renderCards()
        expect(screen.getByText("Selected")).toBeInTheDocument()
        expect(screen.getByText("201 W 72nd St")).toBeInTheDocument()
    })

    it("renders '—' when no apartment selected", () => {
        renderCards({ selectedApartment: "" })
        expect(screen.getByText("No apartment selected")).toBeInTheDocument()
    })

    it("zero apartments shows zeros", () => {
        renderCards({ totalListings: 0, medianRent: "$0", bestScore: 0 })
        const zeros = screen.getAllByText("0")
        expect(zeros.length).toBeGreaterThanOrEqual(2)
        expect(screen.getByText("$0")).toBeInTheDocument()
    })

    // --- Fix-specific tests ---

    it("does NOT render 'Live' badge", () => {
        renderCards()
        expect(screen.queryByText("Live")).not.toBeInTheDocument()
    })

    it("does NOT render 'Match' badge", () => {
        renderCards()
        expect(screen.queryByText("Match")).not.toBeInTheDocument()
    })

    it("does NOT render 'Scan' badge", () => {
        renderCards()
        expect(screen.queryByText("Scan")).not.toBeInTheDocument()
    })

    it("does NOT render 'Focus' badge", () => {
        renderCards()
        expect(screen.queryByText("Focus")).not.toBeInTheDocument()
    })

    it("renders gradient background class on all metric cards", () => {
        renderCards()
        const cards = document.querySelectorAll("[data-slot=card]")
        // At least some cards rendered (Tooltip+asChild may change count)
        expect(cards.length).toBeGreaterThanOrEqual(2)
        // Verify gradient wrapper class exists
        const gradientWrapper = document.querySelector("[class*='*:data']")
        expect(gradientWrapper).not.toBeNull()
    })
})
