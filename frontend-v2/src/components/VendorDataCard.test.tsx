import { render, screen } from "@testing-library/react"
import { describe, expect, it } from "vitest"
import { VendorDataCard } from "@/components/VendorDataCard"
import type { VendorResult } from "@/types"

const baseVendor: VendorResult = {
    provider: "rentcast",
    sourceListingId: "test-123",
    sourceName: "RentCast",
    rent: 3200,
    bedrooms: 2,
    bathrooms: 1.5,
    squareFeet: 950,
    elevator: "unknown",
    laundry: "unknown",
    doorman: "unknown",
    liveInSuper: "unknown",
    dishwasher: "unknown",
    unitNumber: "",
    description: "",
    listingStatus: "",
    confidence: "medium",
    rentRangeLow: 3100,
    rentRangeHigh: 3350,
    yearBuilt: 1985,
    lastSalePrice: 420000,
    featuresJson: JSON.stringify({
        floorCount: 1,
        garage: false,
        pool: false,
        cooling: true,
        heating: true,
        viewType: "City"
    })
}

describe("VendorDataCard", () => {
    it("renders rent with range", () => {
        render(<VendorDataCard vendor={baseVendor} />)
        expect(screen.getByText("$3,200")).toBeDefined()
        expect(screen.getByText("$3,100 – $3,350")).toBeDefined()
    })

    it("renders property stats", () => {
        render(<VendorDataCard vendor={baseVendor} />)
        expect(screen.getByText("950")).toBeDefined()
        expect(screen.getByText(/1,?985/)).toBeDefined() // yearBuilt with optional comma
        expect(screen.getByText("$420,000")).toBeDefined()
    })

    it("renders features from JSON", () => {
        render(<VendorDataCard vendor={baseVendor} />)
        expect(screen.getByText("Cooling")).toBeDefined()
        expect(screen.getByText("Heating")).toBeDefined()
        expect(screen.getByText("View")).toBeDefined()
        // Verify yes/no values are rendered (getAllByText since multiple features may have same value)
        const yesValues = screen.getAllByText("Yes")
        expect(yesValues.length).toBeGreaterThanOrEqual(2) // cooling + heating
        const noValues = screen.getAllByText("No")
        expect(noValues.length).toBeGreaterThanOrEqual(2) // garage + pool
    })

    it("renders 'no rent estimate' when rent is 0", () => {
        const partial = { ...baseVendor, rent: 0 }
        render(<VendorDataCard vendor={partial} />)
        expect(screen.getByText("no rent estimate")).toBeDefined()
    })

    it("renders rent without range when ranges are 0", () => {
        const noRange = { ...baseVendor, rentRangeLow: 0, rentRangeHigh: 0 }
        render(<VendorDataCard vendor={noRange} />)
        expect(screen.getByText("$3,200")).toBeDefined()
        expect(screen.queryByText("$3,100 – $3,350")).toBeNull()
    })

    it("hides features section when featuresJson is empty", () => {
        const noFeatures = { ...baseVendor, featuresJson: "" }
        render(<VendorDataCard vendor={noFeatures} />)
        expect(screen.queryByText("Features")).toBeNull()
    })

    it("hides features section when featuresJson is malformed", () => {
        const badJson = { ...baseVendor, featuresJson: "{not valid" }
        render(<VendorDataCard vendor={badJson} />)
        expect(screen.queryByText("Features")).toBeNull()
    })

    it("renders source attribution", () => {
        render(<VendorDataCard vendor={baseVendor} />)
        expect(screen.getByText("Powered by RentCast")).toBeDefined()
    })

    it("handles null featuresJson", () => {
        const nullFeatures = { ...baseVendor, featuresJson: "null" }
        render(<VendorDataCard vendor={nullFeatures} />)
        expect(screen.queryByText("Features")).toBeNull()
    })
})
