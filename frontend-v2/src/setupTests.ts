import { cleanup } from "@testing-library/react"
import "@testing-library/jest-dom/vitest"
import { afterEach, vi } from "vitest"

// --- Cleanup ---

afterEach(() => {
    cleanup()
    try {
        localStorage.clear()
    } catch {
        /* ignore */
    }
})

// --- Cleanup ---

afterEach(() => {
    cleanup()
    try {
        localStorage.clear()
    } catch {
        /* ignore */
    }
})

// --- jsdom crypto polyfill (crypto.randomUUID not in jsdom) ---

Object.defineProperty(globalThis, "crypto", {
    writable: true,
    value: {
        ...globalThis.crypto,
        randomUUID: () => "00000000-0000-4000-8000-000000000000"
    }
})

// --- Faro / Telemetry mock ---

vi.mock("@/observability/faro.context", () => ({
    FaroProvider: ({ children }: { children: React.ReactNode }) => children,
    useFaro: () => undefined
}))

// --- Leaflet & react-leaflet mocks ---

// Mock leaflet CSS imports
vi.mock("leaflet/dist/leaflet.css", () => ({}))
vi.mock("leaflet-draw/dist/leaflet.draw.css", () => ({}))
vi.mock("leaflet.markercluster/dist/MarkerCluster.css", () => ({}))
vi.mock("leaflet.markercluster/dist/MarkerCluster.Default.css", () => ({}))

// Mock leaflet global
const mockMapInstance = {
    on: vi.fn().mockReturnThis(),
    off: vi.fn().mockReturnThis(),
    remove: vi.fn(),
    flyTo: vi.fn(),
    setView: vi.fn(),
    getZoom: vi.fn(() => 15),
    getCenter: vi.fn(() => ({ lat: 40.758, lng: -73.9855 })),
    fitBounds: vi.fn(),
    invalidateSize: vi.fn(),
    addLayer: vi.fn(),
    removeLayer: vi.fn(),
    hasLayer: vi.fn(() => false),
    latLngToContainerPoint: vi.fn(() => ({ x: 0, y: 0 })),
    containerPointToLatLng: vi.fn(() => ({ lat: 40.758, lng: -73.9855 })),
    getBoundsZoom: vi.fn(() => 15)
}

Object.defineProperty(window, "L", {
    writable: true,
    value: {
        map: vi.fn(() => mockMapInstance),
        tileLayer: vi.fn(() => ({
            addTo: vi.fn().mockReturnThis()
        })),
        marker: vi.fn(() => ({
            addTo: vi.fn().mockReturnThis(),
            bindPopup: vi.fn().mockReturnThis(),
            on: vi.fn().mockReturnThis(),
            off: vi.fn().mockReturnThis(),
            setLatLng: vi.fn().mockReturnThis(),
            getLatLng: vi.fn(() => ({ lat: 40.758, lng: -73.9855 })),
            remove: vi.fn()
        })),
        circle: vi.fn(() => ({
            addTo: vi.fn().mockReturnThis(),
            remove: vi.fn()
        })),
        polygon: vi.fn(() => ({
            addTo: vi.fn().mockReturnThis(),
            remove: vi.fn()
        })),
        icon: vi.fn(() => ({})),
        divIcon: vi.fn(() => ({})),
        featureGroup: vi.fn(() => ({
            addTo: vi.fn().mockReturnThis(),
            addLayer: vi.fn().mockReturnThis(),
            removeLayer: vi.fn().mockReturnThis(),
            clearLayers: vi.fn().mockReturnThis(),
            getBounds: vi.fn(() => ({
                isValid: vi.fn(() => false)
            }))
        })),
        control: {
            zoom: vi.fn(() => ({
                addTo: vi.fn().mockReturnThis()
            })),
            scale: vi.fn(() => ({
                addTo: vi.fn().mockReturnThis()
            }))
        },
        latLng: vi.fn((lat: number, lng: number) => ({ lat, lng })),
        latLngBounds: vi.fn(() => ({
            extend: vi.fn().mockReturnThis(),
            isValid: vi.fn(() => true),
            getCenter: vi.fn(() => ({ lat: 40.758, lng: -73.9855 })),
            getSouthWest: vi.fn(() => ({ lat: 40.7, lng: -74.0 })),
            getNorthEast: vi.fn(() => ({ lat: 40.8, lng: -73.9 })),
            pad: vi.fn().mockReturnThis()
        })),
        Browser: {},
        Util: {},
        DomEvent: {
            on: vi.fn(),
            off: vi.fn(),
            stopPropagation: vi.fn(),
            preventDefault: vi.fn(),
            disableClickPropagation: vi.fn()
        },
        DomUtil: {
            get: vi.fn(() => document.createElement("div")),
            create: vi.fn(() => document.createElement("div")),
            addClass: vi.fn(),
            removeClass: vi.fn(),
            hasClass: vi.fn(() => false),
            setOpacity: vi.fn(),
            testProp: vi.fn(() => true)
        },
        Point: vi.fn((x: number, y: number) => ({ x, y })),
        CRS: { EPSG3857: {} },
        Draw: {
            Polygon: vi.fn(),
            Rectangle: vi.fn(),
            Circle: vi.fn(),
            Marker: vi.fn(),
            Event: {
                CREATED: "draw:created",
                EDITED: "draw:edited",
                DELETED: "draw:deleted",
                DRAWSTOP: "draw:drawstop"
            }
        },
        markerClusterGroup: vi.fn(() => ({
            addTo: vi.fn().mockReturnThis(),
            addLayer: vi.fn().mockReturnThis(),
            removeLayer: vi.fn().mockReturnThis(),
            clearLayers: vi.fn().mockReturnThis(),
            on: vi.fn().mockReturnThis(),
            off: vi.fn().mockReturnThis()
        }))
    }
})

// Mock react-leaflet components — render simple divs with data-testid
vi.mock("react-leaflet", async () => {
    const React = await import("react")
    return {
        MapContainer: ({
            children,
            center,
            zoom
        }: {
            children: React.ReactNode
            center: [number, number]
            zoom: number
        }) =>
            React.createElement(
                "div",
                {
                    "data-testid": "map-container",
                    "data-center": JSON.stringify(center),
                    "data-zoom": zoom
                },
                children
            ),
        TileLayer: () =>
            React.createElement("div", { "data-testid": "tile-layer" }),
        Marker: ({
            position,
            children
        }: {
            position: [number, number]
            children: React.ReactNode
        }) =>
            React.createElement(
                "div",
                {
                    "data-testid": "map-marker",
                    "data-position": JSON.stringify(position)
                },
                children
            ),
        Popup: ({ children }: { children: React.ReactNode }) =>
            React.createElement(
                "div",
                { "data-testid": "map-popup" },
                children
            ),
        Tooltip: ({ children }: { children: React.ReactNode }) =>
            React.createElement(
                "div",
                { "data-testid": "map-tooltip" },
                children
            ),
        useMap: () => ({
            flyTo: vi.fn(),
            setView: vi.fn(),
            getZoom: vi.fn(() => 15),
            getCenter: vi.fn(() => ({ lat: 40.758, lng: -73.9855 })),
            fitBounds: vi.fn(),
            on: vi.fn().mockReturnThis(),
            off: vi.fn().mockReturnThis(),
            invalidateSize: vi.fn()
        }),
        useMapEvents: vi.fn(() => null)
    }
})

// Mock our Map UI components that wrap react-leaflet
vi.mock("@/components/ui/map", async () => {
    const React = await import("react")
    return {
        Map: ({ children }: { children: React.ReactNode }) =>
            React.createElement(
                "div",
                { "data-testid": "map-ui-container" },
                children
            ),
        MapMarker: ({
            position,
            children
        }: {
            position: [number, number]
            children: React.ReactNode
        }) =>
            React.createElement(
                "div",
                {
                    "data-testid": "map-ui-marker",
                    "data-position": JSON.stringify(position)
                },
                children
            ),
        MapMarkerClusterGroup: ({ children }: { children: React.ReactNode }) =>
            React.createElement(
                "div",
                { "data-testid": "marker-cluster" },
                children
            ),
        MapPopup: ({ children }: { children: React.ReactNode }) =>
            React.createElement(
                "div",
                { "data-testid": "map-ui-popup" },
                children
            ),
        MapTileLayer: () =>
            React.createElement("div", { "data-testid": "map-ui-tile" }),
        MapTooltip: ({ children }: { children: React.ReactNode }) =>
            React.createElement(
                "div",
                { "data-testid": "map-ui-tooltip" },
                children
            ),
        MapEmptySpaceHandler: () => null,
        MapFullscreenControl: () => null,
        MapLayers: ({ children }: { children: React.ReactNode }) =>
            React.createElement(
                "div",
                { "data-testid": "map-layers" },
                children
            ),
        MapLayerGroup: ({ children }: { children: React.ReactNode }) =>
            React.createElement(
                "div",
                { "data-testid": "map-layer-group" },
                children
            ),
        MapLayersControl: () => null,
        MapControlContainer: ({ children }: { children: React.ReactNode }) =>
            React.createElement(
                "div",
                { "data-testid": "map-control-container" },
                children
            )
    }
})

// Mock leaflet.markercluster (used by our Map wrapper)
vi.mock("leaflet.markercluster", () => ({}))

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
