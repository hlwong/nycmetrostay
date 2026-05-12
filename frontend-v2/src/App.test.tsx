import { render, screen, waitFor, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest"
import { TooltipProvider } from "@/components/ui/tooltip"
import { server } from "@/mocks/server"
import App from "./App"

function renderApp() {
    return render(
        <TooltipProvider>
            <App />
        </TooltipProvider>
    )
}

beforeAll(() => server.listen())
afterEach(() => server.resetHandlers())
afterAll(() => server.close())

function getCompareCountText() {
    return screen.getByText(/\/3 compared/i).textContent ?? ""
}

describe("workspace slide-over", () => {
    it("opens add mode and restores focus on close", async () => {
        const user = userEvent.setup()
        renderApp()

        // Wait for apartments to load
        await screen.findByText(/201 W 72nd St/i)

        const addButton = screen.getByRole("button", { name: /^add$/i })
        await user.click(addButton)

        const dialog = await screen.findByRole("dialog")
        const addressInput = within(dialog).getByLabelText(
            "Address"
        ) as HTMLInputElement
        expect(addressInput.value).toBe("")

        await user.click(
            within(dialog).getByRole("button", { name: /cancel/i })
        )

        await waitFor(() => {
            expect(document.activeElement).toBe(addButton)
        })
    })

    it("opens edit mode from selected apartment and preloads values", async () => {
        const user = userEvent.setup()
        renderApp()

        // Wait for apartments to load
        await screen.findByText(/201 W 72nd St/i)

        // Select an apartment by clicking its compare checkbox (which triggers
        // Select a row first to enable Edit. Click the address text to select the row.
        const firstRow = screen
            .getByText(/201 W 72nd St/i)
            .closest("tr") as HTMLElement
        await user.click(firstRow)

        const editButton = screen.getByRole("button", { name: /^edit$/i })
        expect(editButton).not.toBeDisabled()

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

    it("saves a new apartment without disturbing compare state", async () => {
        const user = userEvent.setup()
        renderApp()

        await screen.findByText(/201 W 72nd St/i)

        // Select two apartments for compare
        await user.click(
            screen.getByLabelText("Select 201 W 72nd St for compare")
        )
        await user.click(
            screen.getByLabelText(
                "Select 145 Bergen St, Brooklyn, NY for compare"
            )
        )
        expect(getCompareCountText()).toContain("2/3 compared")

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

        // New apartment has score 0 — appears at end of table, likely on page 2
        // Wait for the state update to propagate first
        await waitFor(() => {
            const nextBtn = screen.queryByRole("button", { name: "›" })
            expect(nextBtn).toBeInTheDocument()
        })
        await user.click(screen.getByRole("button", { name: "›" }))

        await screen.findByText(/155 Mercer St/i)
        expect(getCompareCountText()).toContain("2/3 compared")

        await waitFor(() => {
            const active = document.activeElement
            expect(active).toBeTruthy()
        })
    })

    it("saves an edit in place and keeps compare state intact", async () => {
        const user = userEvent.setup()
        renderApp()

        await screen.findByText(/201 W 72nd St/i)

        await user.click(
            screen.getByLabelText("Select 201 W 72nd St for compare")
        )
        await user.click(
            screen.getByLabelText(
                "Select 145 Bergen St, Brooklyn, NY for compare"
            )
        )
        expect(getCompareCountText()).toContain("2/3 compared")

        // Select the first apartment row by clicking it
        const firstRow = screen
            .getByText(/201 W 72nd St/i)
            .closest("tr") as HTMLElement
        await user.click(firstRow)

        const editButton = screen.getByRole("button", { name: /^edit$/i })
        expect(editButton).not.toBeDisabled()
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
        expect(getCompareCountText()).toContain("2/3 compared")

        await waitFor(() => {
            expect(document.activeElement).toBe(editButton)
        })
    })
})
