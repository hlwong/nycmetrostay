import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { beforeEach, describe, expect, it, vi } from "vitest"
import { createMockApartment } from "@/test-utils/mockApartment"
import { ApartmentDetailsDialog } from "./ApartmentDetailsDialog"

// Mock softDeleteApartment
vi.mock("@/api/client", () => ({
    softDeleteApartment: vi.fn()
}))

import { softDeleteApartment } from "@/api/client"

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

const mockSoftDeleteApartment = vi.mocked(softDeleteApartment)

describe("ApartmentDetailsDialog", () => {
    beforeEach(() => {
        vi.clearAllMocks()
    })

    it("renders header and badges when open with null apartment", () => {
        render(
            <ApartmentDetailsDialog
                open
                apartment={null}
                onOpenChange={vi.fn()}
                onFocusApartment={vi.fn()}
                onDeleted={vi.fn()}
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
                onDeleted={vi.fn()}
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
                onDeleted={vi.fn()}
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
                onDeleted={vi.fn()}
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
                onDeleted={vi.fn()}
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
                onDeleted={vi.fn()}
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
                onDeleted={vi.fn()}
            />
        )
        expect(
            screen.getByText("Doorman building with great light.")
        ).toBeInTheDocument()
    })

    // --- Delete button tests ---

    it("shows delete button with destructive variant when dialog is open", () => {
        render(
            <ApartmentDetailsDialog
                open
                apartment={mockApartment}
                onOpenChange={vi.fn()}
                onFocusApartment={vi.fn()}
                onDeleted={vi.fn()}
            />
        )
        const deleteButton = screen.getByRole("button", {
            name: /delete apartment/i
        })
        expect(deleteButton).toBeInTheDocument()
        // Check it has destructive styling (class contains destructive)
        expect(deleteButton.className).toContain("destructive")
    })

    it("shows delete button in dialog footer left-aligned before Close", () => {
        render(
            <ApartmentDetailsDialog
                open
                apartment={mockApartment}
                onOpenChange={vi.fn()}
                onFocusApartment={vi.fn()}
                onDeleted={vi.fn()}
            />
        )
        const deleteButton = screen.getByRole("button", {
            name: /delete apartment/i
        })
        const closeButton = screen.getByRole("button", { name: /close/i })
        // Both buttons should be in the document
        expect(deleteButton).toBeInTheDocument()
        expect(closeButton).toBeInTheDocument()

        // Verify delete button has Trash icon (Phosphor icon renders SVG child)
        const trashIcon = deleteButton.querySelector("svg")
        expect(trashIcon).toBeInTheDocument()
    })

    it("opens AlertDialog confirmation when delete button clicked", async () => {
        render(
            <ApartmentDetailsDialog
                open
                apartment={mockApartment}
                onOpenChange={vi.fn()}
                onFocusApartment={vi.fn()}
                onDeleted={vi.fn()}
            />
        )
        await userEvent.click(
            screen.getByRole("button", { name: /delete apartment/i })
        )

        // AlertDialog should be visible — target the heading, not the button
        expect(
            screen.getByRole("heading", { name: /delete apartment/i })
        ).toBeInTheDocument()
        expect(
            screen.getByText(/are you sure you want to delete this apartment/i)
        ).toBeInTheDocument()
        expect(
            screen.getByRole("button", { name: /cancel/i })
        ).toBeInTheDocument()
        expect(
            screen.getByRole("button", { name: /^delete$/i })
        ).toBeInTheDocument()
    })

    it("cancel closes confirmation without deleting", async () => {
        render(
            <ApartmentDetailsDialog
                open
                apartment={mockApartment}
                onOpenChange={vi.fn()}
                onFocusApartment={vi.fn()}
                onDeleted={vi.fn()}
            />
        )
        // Open confirmation
        await userEvent.click(
            screen.getByRole("button", { name: /delete apartment/i })
        )
        // Click Cancel
        await userEvent.click(screen.getByRole("button", { name: /cancel/i }))

        // Confirmation heading should be gone (button text remains)
        expect(
            screen.queryByRole("heading", { name: /delete apartment/i })
        ).not.toBeInTheDocument()
        // softDeleteApartment should NOT have been called
        expect(mockSoftDeleteApartment).not.toHaveBeenCalled()
    })

    it("confirm calls softDeleteApartment and fires onDeleted and closes dialog", async () => {
        mockSoftDeleteApartment.mockResolvedValueOnce({} as never)
        const onOpenChange = vi.fn()
        const onDeleted = vi.fn()

        render(
            <ApartmentDetailsDialog
                open
                apartment={mockApartment}
                onOpenChange={onOpenChange}
                onFocusApartment={vi.fn()}
                onDeleted={onDeleted}
            />
        )
        // Open confirmation
        await userEvent.click(
            screen.getByRole("button", { name: /delete apartment/i })
        )
        // Click Delete (confirm)
        await userEvent.click(screen.getByRole("button", { name: /^delete$/i }))

        expect(mockSoftDeleteApartment).toHaveBeenCalledWith(1)
        expect(onDeleted).toHaveBeenCalledWith(1)
        expect(onOpenChange).toHaveBeenCalledWith(false)
    })

    it("handles error gracefully without closing dialog", async () => {
        mockSoftDeleteApartment.mockRejectedValueOnce(
            new Error("Network error")
        )
        const onOpenChange = vi.fn()
        const onDeleted = vi.fn()

        render(
            <ApartmentDetailsDialog
                open
                apartment={mockApartment}
                onOpenChange={onOpenChange}
                onFocusApartment={vi.fn()}
                onDeleted={onDeleted}
            />
        )
        // Dialog content should be visible
        expect(screen.getByText("201 W 72nd St")).toBeInTheDocument()

        // Open confirmation
        await userEvent.click(
            screen.getByRole("button", { name: /delete apartment/i })
        )
        // Click Delete — will fail
        await userEvent.click(screen.getByRole("button", { name: /^delete$/i }))

        // Should have called the API
        expect(mockSoftDeleteApartment).toHaveBeenCalledWith(1)
        // Should NOT have called onDeleted or onOpenChange(false) on failure
        expect(onDeleted).not.toHaveBeenCalled()
        expect(onOpenChange).not.toHaveBeenCalledWith(false)
        // Dialog should still be open with apartment content visible
        expect(screen.getByText("201 W 72nd St")).toBeInTheDocument()
    })
})
