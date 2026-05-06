import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { describe, expect, it, vi } from "vitest"
import { PinScoreDial } from "./PinScoreDial"

describe("PinScoreDial", () => {
    it("renders score badge", () => {
        render(<PinScoreDial score={85} />)
        expect(screen.getByText("85")).toBeInTheDocument()
    })

    it("applies selected ring styling", () => {
        const { container } = render(<PinScoreDial score={85} selected />)
        const badge = container.querySelector("[class*='ring-2']")
        expect(badge).toBeTruthy()
    })

    it("shows address label at high zoom (zoom > 14)", () => {
        render(<PinScoreDial score={85} address="201 W 72nd St" zoom={15} />)
        expect(screen.getByText("201 W 72nd St")).toBeInTheDocument()
    })

    it("hides address label at low zoom (zoom <= 14)", () => {
        render(<PinScoreDial score={85} address="201 W 72nd St" zoom={13} />)
        expect(screen.queryByText("201 W 72nd St")).not.toBeInTheDocument()
    })

    it("shows plus indicator when visible and high zoom", () => {
        render(<PinScoreDial score={85} plusIndicatorVisible zoom={15} />)
        expect(screen.getByRole("button")).toBeInTheDocument()
    })

    it("hides plus indicator at low zoom", () => {
        render(<PinScoreDial score={85} plusIndicatorVisible zoom={12} />)
        expect(screen.queryByRole("button")).not.toBeInTheDocument()
    })

    it("hides plus indicator when not visible even at high zoom", () => {
        render(
            <PinScoreDial score={85} plusIndicatorVisible={false} zoom={15} />
        )
        expect(screen.queryByRole("button")).not.toBeInTheDocument()
    })

    it("calls onPlusClick when plus button clicked", async () => {
        const onClick = vi.fn()
        render(
            <PinScoreDial
                score={85}
                plusIndicatorVisible
                zoom={15}
                onPlusClick={onClick}
            />
        )
        await userEvent.click(screen.getByRole("button"))
        expect(onClick).toHaveBeenCalledOnce()
    })

    it("renders score 0 and 100 at boundaries", () => {
        const { rerender } = render(<PinScoreDial score={0} />)
        expect(screen.getByText("0")).toBeInTheDocument()
        rerender(<PinScoreDial score={100} />)
        expect(screen.getByText("100")).toBeInTheDocument()
    })

    it("always shows badge regardless of zoom", () => {
        render(<PinScoreDial score={50} zoom={8} />)
        expect(screen.getByText("50")).toBeInTheDocument()
    })
})
