import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { describe, expect, it, vi } from "vitest"
import { CompareSheet } from "./CompareSheet"
import type { Apartment } from "@/types"

const apt1: Apartment = {
    id: "apt-1", address: "201 W 72nd St", neighborhood: "Upper West Side",
    lat: 40.7789, lng: -73.9815, rent: 4650, beds: "1 bed", baths: "1 bath",
    sqft: 720, score: 94, transit: "4 min to 72 St", status: "Active",
    note: "Great doorman building.", amenities: ["Doorman", "Laundry"],
    selected: false, nearbyPOIs: [],
}

const apt2: Apartment = {
    id: "apt-2", address: "118 Wythe Ave", neighborhood: "Williamsburg",
    lat: 40.7196, lng: -73.9581, rent: 3980, beds: "Studio", baths: "1 bath",
    sqft: 560, score: 89, transit: "7 min to Bedford Ave", status: "Active",
    note: "Trendy location.", amenities: ["Elevator", "Pets"],
    selected: false, nearbyPOIs: [],
}

const apt3: Apartment = {
    id: "apt-3", address: "44-12 23rd St", neighborhood: "Astoria",
    lat: 40.7532, lng: -73.9352, rent: 3310, beds: "1 bed", baths: "1 bath",
    sqft: 640, score: 86, transit: "8 min to Broadway", status: "Active",
    note: "Quiet street.", amenities: ["Laundry"],
    selected: false, nearbyPOIs: [],
}

describe("CompareSheet", () => {
    it("renders title and badges when open with apartments", () => {
        render(
            <CompareSheet
                open
                onOpenChange={vi.fn()}
                apartments={[apt1, apt2]}
                onSelectApartment={vi.fn()}
            />
        )
        expect(screen.getByText("Compare apartments")).toBeInTheDocument()
        expect(screen.getByText("2 apartments")).toBeInTheDocument()
        expect(screen.getByText("Map linked")).toBeInTheDocument()
    })

    it("renders selected label for first apartment", () => {
        render(
            <CompareSheet
                open
                onOpenChange={vi.fn()}
                apartments={[apt1, apt2]}
                onSelectApartment={vi.fn()}
            />
        )
        expect(screen.getByText("Selected")).toBeInTheDocument()
        expect(screen.getByText("Alternative 1")).toBeInTheDocument()
    })

    it("renders 'Alternative 2' for third apartment", () => {
        render(
            <CompareSheet
                open
                onOpenChange={vi.fn()}
                apartments={[apt1, apt2, apt3]}
                onSelectApartment={vi.fn()}
            />
        )
        expect(screen.getByText("Alternative 2")).toBeInTheDocument()
    })

    it("renders apartment details for all compare items", () => {
        render(
            <CompareSheet
                open
                onOpenChange={vi.fn()}
                apartments={[apt1, apt2]}
                onSelectApartment={vi.fn()}
            />
        )
        expect(screen.getByText("201 W 72nd St")).toBeInTheDocument()
        expect(screen.getByText("118 Wythe Ave")).toBeInTheDocument()
        expect(screen.getByText("$4,650")).toBeInTheDocument()
        expect(screen.getAllByText("94").length).toBeGreaterThan(0)
    })

    it("caps at 3 apartments", () => {
        render(
            <CompareSheet
                open
                onOpenChange={vi.fn()}
                apartments={[apt1, apt2, apt3, apt1]}
                onSelectApartment={vi.fn()}
            />
        )
        expect(screen.getByText("3 apartments")).toBeInTheDocument()
    })

    it("calls onSelectApartment and closes on focus click", async () => {
        const onSelect = vi.fn()
        const onOpenChange = vi.fn()
        render(
            <CompareSheet
                open
                onOpenChange={onOpenChange}
                apartments={[apt2]}
                onSelectApartment={onSelect}
            />
        )
        const focusButtons = screen.getAllByText("Focus this apartment")
        await userEvent.click(focusButtons[0])

        expect(onSelect).toHaveBeenCalledWith("apt-2")
        expect(onOpenChange).toHaveBeenCalledWith(false)
    })

    it("calls onOpenChange(false) when close clicked", async () => {
        const onOpenChange = vi.fn()
        render(
            <CompareSheet
                open
                onOpenChange={onOpenChange}
                apartments={[apt1]}
                onSelectApartment={vi.fn()}
            />
        )
        await userEvent.click(screen.getByText("Close"))
        expect(onOpenChange).toHaveBeenCalledWith(false)
    })

    it("renders amenities for each apartment", () => {
        render(
            <CompareSheet
                open
                onOpenChange={vi.fn()}
                apartments={[apt1, apt2]}
                onSelectApartment={vi.fn()}
            />
        )
        expect(screen.getByText("Doorman")).toBeInTheDocument()
        expect(screen.getByText("Elevator")).toBeInTheDocument()
        expect(screen.getByText("Pets")).toBeInTheDocument()
    })

    it("renders score badges for each apartment", () => {
        render(
            <CompareSheet
                open
                onOpenChange={vi.fn()}
                apartments={[apt1, apt2]}
                onSelectApartment={vi.fn()}
            />
        )
        expect(screen.getByText("94")).toBeInTheDocument()
        expect(screen.getByText("89")).toBeInTheDocument()
    })
})
