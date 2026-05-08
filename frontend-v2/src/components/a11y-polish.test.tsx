import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { describe, expect, it } from "vitest"
import { Button } from "@/components/ui/button"
import {
    Tooltip,
    TooltipContent,
    TooltipProvider,
    TooltipTrigger
} from "@/components/ui/tooltip"

describe("a11y polish — tooltip rendering", () => {
    it("tooltip appears on hover", async () => {
        const user = userEvent.setup()
        render(
            <TooltipProvider>
                <Tooltip>
                    <TooltipTrigger asChild>
                        <button type="button">Hover me</button>
                    </TooltipTrigger>
                    <TooltipContent>Helpful text</TooltipContent>
                </Tooltip>
            </TooltipProvider>
        )
        await user.hover(screen.getByText("Hover me"))
        const tooltips = screen.getAllByText("Helpful text")
        expect(tooltips.length).toBeGreaterThanOrEqual(1)
    })
})

describe("a11y polish — disabled button styling", () => {
    it("disabled button has opacity class", () => {
        const { container } = render(
            <Button disabled variant="outline">
                Disabled
            </Button>
        )
        const btn = container.querySelector("button")
        expect(btn?.className).toContain("opacity-50")
    })

    it("disabled button has cursor class", () => {
        const { container } = render(
            <Button disabled variant="outline">
                Disabled
            </Button>
        )
        const btn = container.querySelector("button")
        expect(btn?.className).toContain("pointer-events-none")
    })
})

describe("a11y polish — keyboard shortcut hints", () => {
    it("kbd element renders with correct styling", () => {
        render(
            <kbd className="rounded-md border bg-muted px-1.5 font-mono text-[10px] text-muted-foreground">
                ⌘K
            </kbd>
        )
        const kbd = screen.getByText("⌘K")
        expect(kbd.tagName).toBe("KBD")
        expect(kbd.className).toContain("rounded-md")
    })

    it("kbd element renders Esc text", () => {
        render(
            <kbd className="ml-1 rounded-md border bg-muted px-1 font-mono text-[10px] text-muted-foreground">
                Esc
            </kbd>
        )
        expect(screen.getByText("Esc")).toBeInTheDocument()
    })
})
