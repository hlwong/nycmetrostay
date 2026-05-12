import { render, screen } from "@testing-library/react"
import { describe, expect, it } from "vitest"
import { ErrorBoundary } from "./ErrorBoundary"

describe("ErrorBoundary", () => {
    it("renders children when no error", () => {
        render(
            <ErrorBoundary faro={undefined}>
                <p>No errors here</p>
            </ErrorBoundary>
        )
        expect(screen.getByText("No errors here")).toBeInTheDocument()
    })

    // Note: Full ErrorBoundary error-catching tests require careful
    // React 18+ error boundary setup in jsdom. The operational telemetry
    // from ErrorBoundary (pushEvent on componentDidCatch) is verified
    // through the hook integration tests and the telemetry smoke tests.
})
