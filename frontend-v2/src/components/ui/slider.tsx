import { Slider as SliderPrimitive } from "radix-ui"
import * as React from "react"

import { cn } from "@/lib/utils"

function Slider({
    className,
    defaultValue,
    value,
    min = 0,
    max = 100,
    step = 1,
    onValueChange,
    ...props
}: React.ComponentProps<typeof SliderPrimitive.Root>) {
    const _values = React.useMemo(
        () =>
            Array.isArray(value)
                ? value
                : Array.isArray(defaultValue)
                  ? defaultValue
                  : [min, max],
        [value, defaultValue, min, max]
    )

    function clampRange(nextValue: number[]) {
        if (nextValue.length !== 2) {
            return nextValue
        }

        const [first, second] = nextValue

        // Clamp each thumb to the overall bounds
        let clampedFirst = Math.min(Math.max(first, min), max)
        let clampedSecond = Math.min(Math.max(second, min), max)

        // 1. Prevent crossover: if first > second, swap so first ≤ second
        if (clampedFirst > clampedSecond) {
            ;[clampedFirst, clampedSecond] = [clampedSecond, clampedFirst]
        }

        // 2. Enforce minimum gap: if gap < step, push second forward
        if (clampedSecond - clampedFirst < step) {
            clampedSecond = Math.min(clampedFirst + step, max)
        }

        return [clampedFirst, clampedSecond]
    }

    return (
        <SliderPrimitive.Root
            data-slot="slider"
            defaultValue={defaultValue}
            value={value}
            min={min}
            max={max}
            step={step}
            onValueChange={nextValue => {
                const clamped = clampRange(nextValue)
                onValueChange?.(clamped)
            }}
            className={cn(
                "relative flex w-full touch-none select-none items-center data-vertical:h-full data-vertical:min-h-40 data-vertical:w-auto data-vertical:flex-col data-disabled:opacity-50",
                className
            )}
            {...props}
        >
            <SliderPrimitive.Track
                data-slot="slider-track"
                className="relative grow overflow-hidden rounded-full bg-input/90 data-horizontal:h-2 data-vertical:h-full data-horizontal:w-full data-vertical:w-2"
            >
                <SliderPrimitive.Range
                    data-slot="slider-range"
                    className="absolute select-none bg-primary data-horizontal:h-full data-vertical:w-full"
                />
            </SliderPrimitive.Track>
            {Array.from({ length: _values.length }, (_, index) => (
                <SliderPrimitive.Thumb
                    data-slot="slider-thumb"
                    // biome-ignore lint/suspicious/noArrayIndexKey: slider thumbs are always 0/1 in stable order
                    key={index}
                    className="block h-4 w-6 shrink-0 select-none rounded-full bg-white not-dark:bg-clip-padding shadow-md ring-1 ring-black/10 transition-[color,box-shadow,background-color] hover:ring-4 hover:ring-ring/30 focus-visible:outline-hidden focus-visible:ring-4 focus-visible:ring-ring/30 disabled:pointer-events-none disabled:opacity-50 data-vertical:h-6 data-vertical:w-4"
                />
            ))}
        </SliderPrimitive.Root>
    )
}

export { Slider }
