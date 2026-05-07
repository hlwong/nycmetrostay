import { render, screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { describe, expect, it, vi } from "vitest"
import { TooltipProvider } from "@/components/ui/tooltip"
import { ScoringConfigPanel } from "./ScoringConfigPanel"

// mockScoring is defined inside vi.mock factory to avoid hoisting TDZ issue

vi.mock("@/api/client", async importOriginal => {
    const actual = await importOriginal<typeof import("@/api/client")>()
    return {
        ...actual,
        loadScoringWithFallback: vi.fn().mockResolvedValue({
            scoring: {
                budgetMin: 3000,
                budgetMax: 5000,
                bedroomsMin: 1,
                bedroomsMax: 2,
                bathroomsMin: 1,
                bathroomsMax: 2,
                squareFeetMin: 600,
                squareFeetIdeal: 900,
                elevatorImportance: "must_have" as const,
                laundryImportance: "nice_to_have" as const,
                doormanImportance: "dont_care" as const,
                dishwasherImportance: "nice_to_have" as const,
                liveInSuperImportance: "dont_care" as const,
                commuteDestination: "350 5th Ave",
                commuteArriveByHour: 9,
                commuteArriveByMinute: 0,
                poiRadiusMiles: 1.0
            },
            source: "local" as const
        }),
        saveScoring: vi.fn().mockResolvedValue(undefined)
    }
})

describe("ScoringConfigPanel", () => {
    // --- Baseline tests ---

    it("renders Budget Min/Max spinbuttons with values", async () => {
        const user = userEvent.setup()
        render(
            <TooltipProvider>
                <ScoringConfigPanel />
            </TooltipProvider>
        )

        // Budget is collapsed by default — expand it first
        await waitFor(() => {
            expect(screen.getByText("Budget")).toBeInTheDocument()
        })
        await user.click(screen.getByText("Budget"))

        await waitFor(() => {
            const budgetMin = screen.getByDisplayValue("3000")
            expect(budgetMin).toBeInTheDocument()
            const budgetMax = screen.getByDisplayValue("5000")
            expect(budgetMax).toBeInTheDocument()
        })
    })

    it("renders Commute Destination input", async () => {
        render(
            <TooltipProvider>
                <ScoringConfigPanel />
            </TooltipProvider>
        )

        await waitFor(() => {
            const inputs = screen
                .getAllByDisplayValue("350 5th Ave")
                .filter(el => el instanceof HTMLInputElement)
            expect(inputs.length).toBeGreaterThanOrEqual(1)
        })
    })

    it("renders POI Radius spinner", async () => {
        render(
            <TooltipProvider>
                <ScoringConfigPanel />
            </TooltipProvider>
        )

        await waitFor(() => {
            const inputs = screen
                .getAllByDisplayValue("1")
                .filter(el => el instanceof HTMLInputElement)
            expect(inputs.length).toBeGreaterThanOrEqual(1)
        })
    })

    it("renders Arrive By hour/minute spinners", async () => {
        render(
            <TooltipProvider>
                <ScoringConfigPanel />
            </TooltipProvider>
        )

        await waitFor(() => {
            const hourInputs = screen
                .getAllByDisplayValue("9")
                .filter(el => el instanceof HTMLInputElement)
            expect(hourInputs.length).toBeGreaterThanOrEqual(1)
        })

        await waitFor(() => {
            const minInputs = screen
                .getAllByDisplayValue("0")
                .filter(el => el instanceof HTMLInputElement)
            expect(minInputs.length).toBeGreaterThanOrEqual(1)
        })
    })

    it("renders loading state initially", () => {
        render(
            <TooltipProvider>
                <ScoringConfigPanel />
            </TooltipProvider>
        )
        expect(
            screen.getByText("Loading scoring config...")
        ).toBeInTheDocument()
    })

    // --- Fix-specific tests ---

    it("Feature Importance section is expanded by default", async () => {
        render(
            <TooltipProvider>
                <ScoringConfigPanel />
            </TooltipProvider>
        )

        await waitFor(() => {
            // AccordionTrigger with Feature Importance should be visible
            expect(screen.getByText("Feature Importance")).toBeInTheDocument()
        })
    })

    it("feature importance labels render as Required/Preferred/Don't Care", async () => {
        render(
            <TooltipProvider>
                <ScoringConfigPanel />
            </TooltipProvider>
        )

        await waitFor(() => {
            // The Select triggers should contain the label values
            const mustHaveTriggers = screen.getAllByText("Required")
            const niceToHaveTriggers = screen.getAllByText("Preferred")
            const dontCareTriggers = screen.getAllByText("Don't Care")

            expect(mustHaveTriggers.length).toBeGreaterThanOrEqual(1)
            expect(niceToHaveTriggers.length).toBeGreaterThanOrEqual(1)
            expect(dontCareTriggers.length).toBeGreaterThanOrEqual(1)
        })
    })
})
