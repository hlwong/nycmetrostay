import { render, screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { describe, expect, it, vi } from "vitest"
import { createMockApartment } from "@/test-utils/mockApartment"
import { AddApartmentSheet } from "./AddApartmentSheet"

const mockApt = createMockApartment({
    id: 1,
    addressInput: "201 W 72nd St",
    addressNormalized: "201 West 72nd Street, Manhattan, New York, NY 10023",
    rent: 4650,
    bedrooms: 1,
    bathrooms: 1,
    squareFeet: 720,
    searchFitScore: 94,
    shortNote: "Great building.",
    doorman: "yes",
    laundry: "in_unit"
})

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
        expect(
            screen.getByRole("heading", { name: "Add apartment" })
        ).toBeInTheDocument()
        expect(screen.getByLabelText("Address")).toBeInTheDocument()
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
        const addressInput = screen.getByLabelText(
            "Address"
        ) as HTMLInputElement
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

        await userEvent.click(
            screen.getByRole("button", { name: /Add apartment/i })
        )

        await waitFor(() => {
            expect(onSave).toHaveBeenCalledWith(
                expect.objectContaining({ addressInput: "155 Mercer St" })
            )
        })
    })

    it("Listing URL input has placeholder text", () => {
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
        const listingUrlInput = screen.getByLabelText("Listing URL")
        expect(listingUrlInput).toHaveAttribute(
            "placeholder",
            "https://streeteasy.com/..."
        )
    })

    it("Detailed Note textarea has placeholder text", () => {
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
        const detailedNote = screen.getByLabelText("Detailed Note")
        expect(detailedNote).toHaveAttribute(
            "placeholder",
            expect.stringContaining("Detailed")
        )
    })

    it("duplicate address disables submit button", () => {
        render(
            <AddApartmentSheet
                open
                mode="edit"
                apartment={mockApt}
                existingAddresses={[{ id: 2, address: "201 W 72nd St" }]}
                onOpenChange={vi.fn()}
                onSaveApartment={vi.fn()}
            />
        )
        const submitButton = screen.getByRole("button", {
            name: /save changes/i
        })
        expect(submitButton).toBeDisabled()
    })

    it("duplicate error text visible", () => {
        render(
            <AddApartmentSheet
                open
                mode="edit"
                apartment={mockApt}
                existingAddresses={[{ id: 2, address: "201 W 72nd St" }]}
                onOpenChange={vi.fn()}
                onSaveApartment={vi.fn()}
            />
        )
        expect(
            screen.getByText("That address already exists.")
        ).toBeInTheDocument()
    })

    it("duplicate error clears when address changes", async () => {
        const user = userEvent.setup()
        render(
            <AddApartmentSheet
                open
                mode="edit"
                apartment={{
                    ...mockApt,
                    addressInput: "201 W 72nd St"
                }}
                existingAddresses={[{ id: 2, address: "201 W 72nd St" }]}
                onOpenChange={vi.fn()}
                onSaveApartment={vi.fn()}
            />
        )
        expect(
            screen.getByText("That address already exists.")
        ).toBeInTheDocument()

        const addressInput = screen.getByLabelText("Address")
        await user.clear(addressInput)
        await user.type(addressInput, "155 Mercer St")

        expect(
            screen.queryByText("That address already exists.")
        ).not.toBeInTheDocument()

        const submitButton = screen.getByRole("button", {
            name: /save changes/i
        })
        expect(submitButton).not.toBeDisabled()
    })

    it("view mode renders read-only fields", () => {
        render(
            <AddApartmentSheet
                open
                mode="view"
                apartment={mockApt}
                existingAddresses={[]}
                onOpenChange={vi.fn()}
                onSaveApartment={vi.fn()}
            />
        )
        expect(screen.getByText("Great building.")).toBeInTheDocument()
        expect(screen.getByRole("button", { name: "Edit" })).toBeInTheDocument()
    })

    it("edit mode renders editable fields", () => {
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
        const addressInput = screen.getByLabelText(
            "Address"
        ) as HTMLInputElement
        expect(addressInput.value).toBe("201 W 72nd St")
        expect(
            screen.getByRole("button", { name: /save changes/i })
        ).toBeInTheDocument()
    })
})
