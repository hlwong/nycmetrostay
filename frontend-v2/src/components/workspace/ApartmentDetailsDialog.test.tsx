import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { describe, expect, it, vi } from "vitest"
import { ApartmentDetailsDialog } from "./ApartmentDetailsDialog"
import type { Apartment } from "@/types"

const mockApartment: Apartment = {
    id: "apt-1",
    address: "201 W 72nd St",
    neighborhood: "Upper West Side",
    lat: 40.7789,
    lng: -73.9815,
    rent: 4650,
    beds: "1 bed",
    baths: "1 bath",
    sqft: 720,
    score: 94,
    transit: "4 min to 72 St",
    status: "Active",
    note: "Doorman building with great light.",
    amenities: ["Doorman", "Laundry", "Elevator"],
    selected: false,
    nearbyPOIs: [],
}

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
        expect(screen.getByText("Map linked")).toBeInTheDocument()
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
        expect(screen.getByText("Upper West Side")).toBeInTheDocument()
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
        expect(onFocus).toHaveBeenCalledWith("apt-1")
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
        expect(screen.queryByText("Focus this apartment")).not.toBeInTheDocument()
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
        expect(screen.getByText("Doorman building with great light.")).toBeInTheDocument()
    })
})
