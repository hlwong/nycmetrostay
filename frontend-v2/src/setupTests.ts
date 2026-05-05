import { cleanup } from "@testing-library/react"
import { afterEach, vi } from "vitest"

afterEach(() => {
    cleanup()
    if (typeof window.localStorage?.clear === "function") {
        window.localStorage.clear()
    }
})

Object.defineProperty(window, "matchMedia", {
    writable: true,
    value: vi.fn().mockImplementation((query: string) => ({
        matches: false,
        media: query,
        onchange: null,
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        addListener: vi.fn(),
        removeListener: vi.fn(),
        dispatchEvent: vi.fn()
    }))
})

class MockResizeObserver {
    observe() {}
    unobserve() {}
    disconnect() {}
}

class MockIntersectionObserver {
    observe() {}
    unobserve() {}
    disconnect() {}
    takeRecords() {
        return []
    }
}

Object.defineProperty(window, "ResizeObserver", {
    writable: true,
    value: MockResizeObserver
})

Object.defineProperty(window, "IntersectionObserver", {
    writable: true,
    value: MockIntersectionObserver
})

if (!window.requestAnimationFrame) {
    window.requestAnimationFrame = (callback: FrameRequestCallback) =>
        window.setTimeout(() => callback(performance.now()), 16)
}

if (!window.cancelAnimationFrame) {
    window.cancelAnimationFrame = (handle: number) =>
        window.clearTimeout(handle)
}
