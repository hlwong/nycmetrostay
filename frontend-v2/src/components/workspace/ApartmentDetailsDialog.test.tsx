import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { describe, expect, it, vi } from "vitest"
import { createMockApartment } from "@/test-utils/mockApartment"
import { ApartmentDetailsDialog } from "./ApartmentDetailsDialog"

const mockApartment = createMockApartment({
    id: 1,
    addressInput: "201 W 72nd St",
    addressNormalized: "201 West 72nd Street, Manhattan, New York, NY 10023",
    rent: 4650,
    bedrooms: 1,
    bathrooms: 1,
    squareFeet: 720,
    searchFitScore: 94,
    shortNote: "Doorman building with great light.",
    doorman: "yes",
    laundry: "in_unit",
    elevator: "yes"
})

describe("ApartmentDetailsDialog", () => {
    it("renders header and badges when open with null apartment", () => {
        render(
            <ApartmentDetailsDialog
                open
                apartment={null}
                onOpenChange={vi.fn()}
                onFocusApartment={vi.fn()}
            />
        )
        expect(screen.getByText("Apartment details")).toBeInTheDocument()
        expect(screen.getByText("Read only")).toBeInTheDocument()
        expect(screen.queryByText("Map linked")).not.toBeInTheDocument()
        expect(screen.getByText("Close")).toBeInTheDocument()
    })

    it("renders apartment details when provided", () => {
        render(
            <ApartmentDetailsDialog
                open
                apartment={mockApartment}
                onOpenChange={vi.fn()}
                onFocusApartment={vi.fn()}
            />
        )
        expect(screen.getByText("201 W 72nd St")).toBeInTheDocument()
        expect(screen.getByText("Manhattan")).toBeInTheDocument()
        expect(screen.getByText("$4,650")).toBeInTheDocument()
        expect(screen.getByText("94")).toBeInTheDocument()
        expect(screen.getByText("Doorman")).toBeInTheDocument()
        expect(screen.getByText("Focus this apartment")).toBeInTheDocument()
        expect(screen.getByText("Open in Google Maps")).toBeInTheDocument()
    })

    it("calls onFocusApartment when focus button clicked", async () => {
        const onFocus = vi.fn()
        render(
            <ApartmentDetailsDialog
                open
                apartment={mockApartment}
                onOpenChange={vi.fn()}
                onFocusApartment={onFocus}
            />
        )
        await userEvent.click(screen.getByText("Focus this apartment"))
        expect(onFocus).toHaveBeenCalledWith(1)
    })

    it("calls onOpenChange(false) when close clicked", async () => {
        const onOpenChange = vi.fn()
        render(
            <ApartmentDetailsDialog
                open
                apartment={mockApartment}
                onOpenChange={onOpenChange}
                onFocusApartment={vi.fn()}
            />
        )
        await userEvent.click(screen.getByText("Close"))
        expect(onOpenChange).toHaveBeenCalledWith(false)
    })

    it("opens Google Maps URL in new tab", async () => {
        const windowOpen = vi.fn()
        vi.stubGlobal("open", windowOpen)

        render(
            <ApartmentDetailsDialog
                open
                apartment={mockApartment}
                onOpenChange={vi.fn()}
                onFocusApartment={vi.fn()}
            />
        )
        await userEvent.click(screen.getByText("Open in Google Maps"))

        expect(windowOpen).toHaveBeenCalledWith(
            expect.stringContaining("google.com/maps"),
            "_blank",
            "noopener,noreferrer"
        )
        vi.unstubAllGlobals()
    })

    it("does not render apartment content when apartment is null", () => {
        render(
            <ApartmentDetailsDialog
                open
                apartment={null}
                onOpenChange={vi.fn()}
                onFocusApartment={vi.fn()}
            />
        )
        expect(
            screen.queryByText("Focus this apartment")
        ).not.toBeInTheDocument()
    })

    it("shows apartment note in dialog", () => {
        render(
            <ApartmentDetailsDialog
                open
                apartment={mockApartment}
                onOpenChange={vi.fn()}
                onFocusApartment={vi.fn()}
            />
        )
        expect(
            screen.getByText("Doorman building with great light.")
        ).toBeInTheDocument()
    })
})
