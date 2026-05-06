import { render, screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { describe, expect, it, vi } from "vitest"
import { AddApartmentSheet } from "./AddApartmentSheet"
import type { Apartment } from "@/types"

const mockApt: Apartment = {
    id: "apt-1", address: "201 W 72nd St", neighborhood: "Upper West Side",
    lat: 40.7789, lng: -73.9815, rent: 4650, beds: "1 bed", baths: "1 bath",
    sqft: 720, score: 94, transit: "4 min to 72 St", status: "Active",
    note: "Great building.", amenities: ["Doorman", "Laundry"],
    selected: false, nearbyPOIs: [],
}

describe("AddApartmentSheet", () => {
    it("renders create mode form fields", () => {
        render(
            <AddApartmentSheet
                open
                mode="create"
                apartment={null}
                existingAddresses={[]}
                onOpenChange={vi.fn()}
                onSaveApartment={vi.fn()}
            />
        )
        expect(screen.getByRole("heading", { name: "Add apartment" })).toBeInTheDocument()
        expect(screen.getByLabelText("Address")).toBeInTheDocument()
        expect(screen.getByLabelText("Neighborhood")).toBeInTheDocument()
        expect(screen.getByText("Cancel")).toBeInTheDocument()
    })

    it("pre-fills address in edit mode", () => {
        render(
            <AddApartmentSheet
                open
                mode="edit"
                apartment={mockApt}
                existingAddresses={[]}
                onOpenChange={vi.fn()}
                onSaveApartment={vi.fn()}
            />
        )
        const addressInput = screen.getByLabelText("Address") as HTMLInputElement
        expect(addressInput.value).toBe("201 W 72nd St")
    })

    it("calls onOpenChange when cancel clicked", async () => {
        const onOpenChange = vi.fn()
        render(
            <AddApartmentSheet
                open
                mode="create"
                apartment={null}
                existingAddresses={[]}
                onOpenChange={onOpenChange}
                onSaveApartment={vi.fn()}
            />
        )
        await userEvent.click(screen.getByText("Cancel"))
        expect(onOpenChange).toHaveBeenCalledWith(false)
    })

    it("calls onSaveApartment with input data", async () => {
        const onSave = vi.fn()
        render(
            <AddApartmentSheet
                open
                mode="create"
                apartment={null}
                existingAddresses={[]}
                onOpenChange={vi.fn()}
                onSaveApartment={onSave}
            />
        )
        const addressInput = screen.getByLabelText("Address")
        await userEvent.type(addressInput, "155 Mercer St")

        await userEvent.click(screen.getByRole("button", { name: /Add apartment/i }))

        await waitFor(() => {
            expect(onSave).toHaveBeenCalledWith(
                expect.objectContaining({ address: "155 Mercer St" })
            )
        })
    })
})
