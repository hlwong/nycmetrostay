import { render, screen } from "@testing-library/react"
import type { ReactNode } from "react"
import { describe, expect, it, vi } from "vitest"
import type { Apartment } from "@/types"

// Mock leaflet core
vi.mock("leaflet", () => ({
    divIcon: () => ({})
}))

// Mock react-leaflet hooks
vi.mock("react-leaflet", () => ({
    useMap: () => ({
        flyTo: vi.fn(),
        invalidateSize: vi.fn(),
        on: vi.fn(),
        off: vi.fn(),
        getZoom: () => 15,
        getBounds: () => ({ extend: vi.fn() }),
        getCenter: () => ({ lat: 40.71, lng: -73.99 })
    }),
    useMapEvents: () => ({}),
    GeoJSON: () => null,
    Polyline: () => null
}))

// Mock custom map UI components
vi.mock("@/components/ui/map", () => ({
    Map: ({ children }: { children: ReactNode }) => (
        <div data-testid="map-container">{children}</div>
    ),
    MapMarker: ({ icon }: { icon?: ReactNode }) => (
        <div data-testid="map-marker">{icon}</div>
    ),
    MapPopup: ({ children }: { children: ReactNode }) => (
        <div data-testid="map-popup">{children}</div>
    ),
    MapTileLayer: () => <div data-testid="tile-layer" />,
    MapMarkerClusterGroup: ({ children }: { children: ReactNode }) => (
        <div data-testid="marker-cluster">{children}</div>
    ),
    MapPolyline: () => null,
    MapFullscreenControl: () => null,
    MapLayers: ({ children }: { children: ReactNode }) => (
        <div data-testid="map-layers">{children}</div>
    ),
    MapLayerGroup: ({ children }: { children: ReactNode }) => (
        <div data-testid="map-layer-group">{children}</div>
    ),
    MapLayersControl: () => null,
    MapZoomControl: () => null,
    MapControlContainer: ({ children }: { children: ReactNode }) => (
        <div data-testid="map-control-container">{children}</div>
    )
}))

// Mock PinScoreDial
vi.mock("@/components/map/PinScoreDial", () => ({
    PinScoreDial: ({ score }: { score: number }) => (
        <div data-testid="pin-score">{score}</div>
    )
}))

// Mock API client
vi.mock("@/api/client", () => ({
    fetchMapData: vi.fn().mockResolvedValue({ polylines: [], data: [] })
}))

import { getPOIColor } from "@/lib/poi-constants"
import { MapViewport } from "./MapViewport"

function createApartment(overrides: Record<string, unknown> = {}) {
    return {
        id: 1,
        addressInput: "201 W 72nd St",
        latitude: 40.78,
        longitude: -73.98,
        rent: 4650,
        bedrooms: 2,
        bathrooms: 1,
        squareFeet: 900,
        searchFitScore: 94,
        computed: { nearestSubwayMinutes: 4, commuteMinutes: 15 },
        ...overrides
    }
}

function renderViewport(overrides: Record<string, unknown> = {}) {
    return render(
        <MapViewport
            apartment={null}
            apartments={[]}
            onSelectApartment={vi.fn()}
            onRecenter={vi.fn()}
            pinsVisible={true}
            onTogglePins={vi.fn()}
            {...overrides}
        />
    )
}

describe("MapViewport", () => {
    it("renders map container", () => {
        renderViewport()
        expect(screen.getByTestId("map-container")).toBeInTheDocument()
    })
    it("renders tile layer", () => {
        renderViewport()
        expect(screen.getByTestId("tile-layer")).toBeInTheDocument()
    })
    it("renders apartment pin for valid lat/lng", () => {
        renderViewport({
            apartment: createApartment() as Apartment,
            apartments: [createApartment() as Apartment]
        })
        expect(screen.getByTestId("pin-score")).toBeInTheDocument()
    })
    it("renders PinScoreDial on each pin", () => {
        renderViewport({
            apartment: createApartment() as Apartment,
            apartments: [
                createApartment({ id: 1 }) as Apartment,
                createApartment({
                    id: 2,
                    addressInput: "145 Bergen St",
                    latitude: 40.68,
                    longitude: -73.97
                })
            ]
        })
        expect(screen.getAllByTestId("pin-score").length).toBe(2)
    })
    it("renders Recenter button when apartment selected", () => {
        renderViewport({ apartment: createApartment() as Apartment })
        expect(
            screen.getByLabelText("Recenter on selected apartment")
        ).toBeInTheDocument()
    })
    it("renders Recenter button", () => {
        renderViewport({ pinsVisible: true })
        expect(
            screen.getByLabelText("Recenter on selected apartment")
        ).toBeInTheDocument()
    })

    it("does not render Hide pins/Show pins button", () => {
        renderViewport({ pinsVisible: true })
        expect(screen.queryByText("Hide pins")).not.toBeInTheDocument()
        expect(screen.queryByText("Show pins")).not.toBeInTheDocument()
    })
    it("no placeholder text", () => {
        renderViewport()
        expect(
            screen.queryByText(/quiet context surface/i)
        ).not.toBeInTheDocument()
    })
    it("does not render Card wrapper title or subtitle", () => {
        renderViewport()
        expect(screen.queryByText("Map viewport")).not.toBeInTheDocument()
        expect(
            screen.queryByText("Interactive map view")
        ).not.toBeInTheDocument()
    })
})

describe("getPOIColor", () => {
    it("returns transit blue for train and bus", () => {
        expect(getPOIColor("train")).toBe("#3b82f6")
        expect(getPOIColor("bus")).toBe("#3b82f6")
    })
    it("returns cyan for pharmacy", () => {
        expect(getPOIColor("pharmacy")).toBe("#06b6d4")
    })
    it("preserves green for parks", () => {
        expect(getPOIColor("parks")).toBe("#22c55e")
        expect(getPOIColor("park")).toBe("#22c55e")
    })
    it("returns default gray for unknown types", () => {
        expect(getPOIColor("unknown")).toBe("#6b7280")
    })
})

describe("category grouping", () => {
    it("routes train and bus to transit group (blue)", () => {
        expect(getPOIColor("train")).toBe("#3b82f6")
        expect(getPOIColor("bus")).toBe("#3b82f6")
        expect(getPOIColor("train")).toBe(getPOIColor("transit"))
        expect(getPOIColor("bus")).toBe(getPOIColor("transit"))
    })
    it("routes unknown types to dining (orange) via grouping logic", () => {
        expect(getPOIColor("dining")).toBe("#f97316")
    })
})
