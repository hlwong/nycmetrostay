import { describe, expect, it } from "vitest"
import { getStatusBadgeVariant } from "./status-utils"

describe("getStatusBadgeVariant", () => {
    it("returns 'secondary' for new", () => {
        expect(getStatusBadgeVariant("new")).toBe("secondary")
    })

    it("returns 'outline' for maybe", () => {
        expect(getStatusBadgeVariant("maybe")).toBe("outline")
    })

    it("returns 'default' for toured", () => {
        expect(getStatusBadgeVariant("toured")).toBe("default")
    })

    it("returns 'default' for shortlist", () => {
        expect(getStatusBadgeVariant("shortlist")).toBe("default")
    })

    it("returns 'destructive' for rejected", () => {
        expect(getStatusBadgeVariant("rejected")).toBe("destructive")
    })
})
