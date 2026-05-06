import { render, screen } from "@testing-library/react"
import { describe, expect, it } from "vitest"
import { PropertyStatsBar } from "./PropertyStatsBar"

describe("PropertyStatsBar", () => {
    it("renders rent, beds, and sqft", () => {
        render(<PropertyStatsBar rent="$4,650" bedrooms={1} sqft={720} />)
        expect(screen.getByText("$4,650")).toBeInTheDocument()
        expect(screen.getByText("1 BR")).toBeInTheDocument()
        expect(screen.getByText("720")).toBeInTheDocument()
    })

    it("renders labels", () => {
        render(<PropertyStatsBar rent="$4,650" bedrooms={1} sqft={720} />)
        expect(screen.getByText("Rent")).toBeInTheDocument()
        expect(screen.getByText("Beds")).toBeInTheDocument()
        expect(screen.getByText("Sqft")).toBeInTheDocument()
    })

    it("renders card variant by default", () => {
        const { container } = render(
            <PropertyStatsBar rent="$0" bedrooms={0} sqft={500} />
        )
        expect(container.querySelector("[data-slot='card']")).toBeTruthy()
    })

    it("renders bare variant without card wrapper", () => {
        const { container } = render(
            <PropertyStatsBar
                rent="$0"
                bedrooms={0}
                sqft={500}
                variant="bare"
            />
        )
        expect(container.querySelector("[data-slot='card']")).toBeFalsy()
    })

    it("renders zero sqft", () => {
        render(<PropertyStatsBar rent="$3,000" bedrooms={2} sqft={0} />)
        expect(screen.getByText("0")).toBeInTheDocument()
    })
})
