import { render, screen } from "@testing-library/react"
import { describe, expect, it } from "vitest"
import App from "./App"
import { demoApartments } from "./data"
import {
    compareApartments,
    computeReviewAdjustment,
    filterApartments,
} from "./workbench"

describe("comparison workbench", () => {
    it("uses the default sort order and hides rejected apartments by default", () => {
        render(<App initialApartments={demoApartments} initialSource="demo" />)

        const headers = [
            screen.getByTestId("apartment-column-101"),
            screen.getByTestId("apartment-column-102"),
            screen.getByTestId("apartment-column-103"),
        ]

        expect(headers[0]).toHaveTextContent("145 Bergen St, Brooklyn, NY")
        expect(headers[1]).toHaveTextContent("310 Malcolm X Blvd, Brooklyn, NY")
        expect(headers[2]).toHaveTextContent("22 India St, Brooklyn, NY")
        expect(
            screen.queryByText("77-12 Roosevelt Ave, Queens, NY")
        ).not.toBeInTheDocument()
    })

    it("applies rejected and must-have failure filters with the expected defaults", () => {
        const sorted = [...demoApartments].sort(compareApartments)

        const defaultVisible = filterApartments(sorted, {
            showRejected: false,
            hideMustHaveFailures: false,
            showOnlyShortlisted: false,
            showTouredOnly: false,
        })

        const tightened = filterApartments(sorted, {
            showRejected: true,
            hideMustHaveFailures: true,
            showOnlyShortlisted: false,
            showTouredOnly: false,
        })

        expect(defaultVisible.map((apartment) => apartment.id)).toEqual([
            101, 103, 102,
        ])
        expect(tightened.map((apartment) => apartment.id)).toEqual([
            101, 103, 104,
        ])
    })

    it("shows confidence and must-have state on the default board", () => {
        render(<App initialApartments={demoApartments} initialSource="demo" />)

        expect(screen.getAllByText(/confidence/i).length).toBeGreaterThan(0)
        expect(
            screen.getAllByText("Matches must-haves").length
        ).toBeGreaterThan(0)
        expect(
            screen.getAllByText("Has unresolved must-haves").length
        ).toBeGreaterThan(0)
        expect(screen.getAllByText("Fails must-have").length).toBeGreaterThan(0)
    })

    it("shows single and batch refresh actions", () => {
        render(<App initialApartments={demoApartments} initialSource="demo" />)

        expect(
            screen.getAllByRole("button", { name: /refresh selected/i }).length
        ).toBeGreaterThan(0)
        expect(
            screen.getAllByRole("button", { name: /^refresh$/i }).length
        ).toBeGreaterThan(0)
    })

    it("shows final decision confidence and stale context messaging when the selected radius changes", async () => {
        const { user } = await import("@testing-library/user-event").then(
            ({ default: userEvent }) => ({ user: userEvent.setup() })
        )
        render(<App initialApartments={demoApartments} initialSource="demo" />)

        await user.click(screen.getAllByText("Preferences")[0])
        const radiusInput = screen.getAllByLabelText("POI radius (miles)")[0]
        await user.clear(radiusInput)
        await user.type(radiusInput, "2")
        await user.click(
            screen.getAllByRole("button", { name: /save preferences/i })[0]
        )
        await user.click(screen.getAllByText(/open context/i)[0])

        expect(screen.getAllByText("High confidence").length).toBeGreaterThan(0)
        expect(
            screen.getAllByText(/current preference: 2.0 mi/i).length
        ).toBeGreaterThan(0)
        expect(
            screen.getAllByText(/refresh to update/i).length
        ).toBeGreaterThan(0)
        expect(
            screen.getAllByText(/still based on the last.*mi refresh/i).length
        ).toBeGreaterThan(0)
    })

    it("clamps review adjustment to [-20, +20]", () => {
        const maxPositive = {
            layoutSpaceRating: 5,
            buildingCommonRating: 5,
            streetNoiseRating: 5,
            valueAfterSeeingRating: 5,
        }
        // 7*1 + 5*1 + 5*1 + 3*1 = 20 → clamped to 20
        expect(computeReviewAdjustment(maxPositive as any)).toBe(20)

        const maxNegative = {
            layoutSpaceRating: 1,
            buildingCommonRating: 1,
            streetNoiseRating: 1,
            valueAfterSeeingRating: 1,
        }
        // 7*(-1) + 5*(-1) + 5*(-1) + 3*(-1) = -20 → clamped to -20
        expect(computeReviewAdjustment(maxNegative as any)).toBe(-20)

        const noRatings = {
            layoutSpaceRating: 0,
            buildingCommonRating: 0,
            streetNoiseRating: 0,
            valueAfterSeeingRating: 0,
        }
        expect(computeReviewAdjustment(noRatings as any)).toBeNull()

        // Partial ratings within bounds
        const partial = {
            layoutSpaceRating: 4,
            buildingCommonRating: 3,
            streetNoiseRating: 2,
            valueAfterSeeingRating: 4,
        }
        // 7*0.5 + 5*0 + 5*(-0.5) + 3*0.5 = 3.5 + 0 - 2.5 + 1.5 = 2.5 → rounds to 3
        expect(computeReviewAdjustment(partial as any)).toBe(3)
    })
})
