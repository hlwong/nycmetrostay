import { render, screen, waitFor, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { describe, expect, it } from "vitest"
import App from "./App"

function getCompareCountText() {
    return screen.getByText(/\/3 checked/i).textContent ?? ""
}

describe("workspace slide-over", () => {
    it("opens create mode from add apartment and restores focus on close", async () => {
        const user = userEvent.setup()
        render(<App />)

        const addButton = screen.getByRole("button", { name: /^add$/i })
        await user.click(addButton)

        const dialog = await screen.findByRole("dialog")
        const addressInput = within(dialog).getByLabelText(
            "Address"
        ) as HTMLInputElement

        expect(addressInput.value).toBe("")
        expect(document.activeElement).toBe(addressInput)

        await user.click(
            within(dialog).getByRole("button", { name: /cancel/i })
        )

        await waitFor(() => {
            expect(document.activeElement).toBe(addButton)
        })
    })

    it("opens edit mode from the selected apartment and preloads values", async () => {
        const user = userEvent.setup()
        render(<App />)

        const editButton = screen.getByRole("button", { name: /^edit$/i })
        await user.click(editButton)

        const dialog = await screen.findByRole("dialog")
        const addressInput = within(dialog).getByLabelText(
            "Address"
        ) as HTMLInputElement

        expect(addressInput.value).toBe("201 W 72nd St")

        await user.click(
            within(dialog).getByRole("button", { name: /cancel/i })
        )

        await waitFor(() => {
            expect(document.activeElement).toBe(editButton)
        })
    })

    it("saves a new apartment without disturbing compare state or focus", async () => {
        const user = userEvent.setup()
        render(<App />)

        await user.click(
            screen.getByLabelText("Select 201 W 72nd St for compare")
        )
        await user.click(
            screen.getByLabelText("Select 118 Wythe Ave for compare")
        )
        expect(getCompareCountText()).toContain("2/3 checked")

        const addButton = screen.getByRole("button", { name: /^add$/i })
        await user.click(addButton)

        const dialog = await screen.findByRole("dialog")

        const addressInput = within(dialog).getByLabelText(
            "Address"
        ) as HTMLInputElement
        await user.type(addressInput, "155 Mercer St")
        expect(addressInput.value).toBe("155 Mercer St")
        await user.click(
            within(dialog).getByRole("button", { name: /add apartment/i })
        )

        await waitFor(() => {
            expect(
                screen.queryAllByText(/155 Mercer St/i).length
            ).toBeGreaterThan(0)
        })
        expect(getCompareCountText()).toContain("2/3 checked")

        await waitFor(() => {
            expect(document.activeElement).toBe(addButton)
        })
    })

    it("saves an edit in place and keeps compare state intact", async () => {
        const user = userEvent.setup()
        render(<App />)

        await user.click(
            screen.getByLabelText("Select 201 W 72nd St for compare")
        )
        await user.click(
            screen.getByLabelText("Select 118 Wythe Ave for compare")
        )
        expect(getCompareCountText()).toContain("2/3 checked")

        await user.click(screen.getByRole("row", { name: /201 w 72nd st/i }))

        const editButton = screen.getByRole("button", { name: /^edit$/i })
        await user.click(editButton)

        const dialog = await screen.findByRole("dialog")
        const addressInput = within(dialog).getByLabelText(
            "Address"
        ) as HTMLInputElement
        await user.clear(addressInput)
        await user.type(addressInput, "201 W 72nd St Suite 2")
        await user.click(
            within(dialog).getByRole("button", { name: /save changes/i })
        )

        await waitFor(() => {
            expect(
                screen.queryAllByText(/201 W 72nd St Suite 2/i).length
            ).toBeGreaterThan(0)
        })
        expect(getCompareCountText()).toContain("2/3 checked")

        await waitFor(() => {
            expect(document.activeElement).toBe(editButton)
        })
    })
})
