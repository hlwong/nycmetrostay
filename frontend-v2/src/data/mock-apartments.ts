// =============================================================================
// Mock seed data — minimal valid apartments for offline/demo fallback.
// Uses the unified backend Apartment type.
// =============================================================================

import type { Apartment } from "@/types"

export const initialApartments: Apartment[] = [
    {
        id: 1,
        addressInput: "201 W 72nd St",
        addressNormalized:
            "201 West 72nd Street, Manhattan, New York, NY 10023",
        listingUrl: "",
        sourceName: "demo",
        sourceListingId: "demo-1",
        rent: 4650,
        bedrooms: 1,
        bathrooms: 1,
        squareFeet: 720,
        elevator: "yes",
        laundry: "in_unit",
        doorman: "yes",
        liveInSuper: "yes",
        dishwasher: "yes",
        latitude: 40.7789,
        longitude: -73.9815,
        vendorSuggestion: {
            provider: "rentcast",
            sourceListingId: "201-W-72nd-St",
            sourceName: "RentCast",
            rent: 4650,
            bedrooms: 1,
            bathrooms: 1,
            squareFeet: 720,
            elevator: "unknown",
            laundry: "unknown",
            doorman: "unknown",
            liveInSuper: "unknown",
            dishwasher: "unknown",
            unitNumber: "",
            description: "",
            listingStatus: "",
            confidence: "medium",
            rentRangeLow: 4500,
            rentRangeHigh: 4800,
            yearBuilt: 1962,
            lastSalePrice: 890000,
            featuresJson:
                '{"floorCount": 22, "garage": false, "pool": false, "cooling": true, "heating": true, "viewType": "City"}'
        },
        vendorPayloadJSON: "{}",
        geocodePayloadJSON: "{}",
        commutePayloadJSON: "{}",
        routePolylineJSON: "{}",
        subwayPayloadJSON: "{}",
        poiPayloadJSON: "{}",
        subwayScoringPayloadJSON: "{}",
        poiScoringPayloadJSON: "{}",
        poiDisplayPayloadJSON: "{}",
        workflowStatus: "new",
        positiveTags: [],
        warningTags: [],
        shortNote: "Spacious pre-war with updated kitchen",
        detailedNote: "",
        layoutSpaceRating: 0,
        buildingCommonRating: 0,
        streetNoiseRating: 0,
        valueAfterSeeingRating: 0,
        mustHaveState: "unresolved",
        confidence: "medium",
        searchFitScore: 94,
        locationFit: 90,
        apartmentSpecFit: 85,
        computed: {
            commutePoints: 8,
            subwayPoints: 9,
            essentialsPoints: 7,
            commuteMinutes: 25,
            nearestSubwayMinutes: 4,
            withinTenMinSubway: true,
            nearbyLinesCount: 3,
            nearestGroceryMinutes: 5,
            nearestPharmacyMinutes: 3,
            essentialsNearbyCount: 12,
            displayContextStale: false,
            budgetPoints: 8,
            bedroomPoints: 7,
            bathroomPoints: 6,
            squareFootagePoints: 7,
            elevatorPoints: 5,
            laundryPoints: 8,
            dishwasherPoints: 5,
            doormanPoints: 5,
            liveInSuperPoints: 3,
            poiContext: {
                radiusMiles: 1,
                counts: {},
                nearestMinutes: {}
            }
        }
    },
    {
        id: 2,
        addressInput: "118 Wythe Ave",
        addressNormalized: "118 Wythe Avenue, Brooklyn, New York, NY 11249",
        listingUrl: "",
        sourceName: "demo",
        sourceListingId: "demo-2",
        rent: 3800,
        bedrooms: 0,
        bathrooms: 1,
        squareFeet: 560,
        elevator: "yes",
        laundry: "in_building",
        doorman: "no",
        liveInSuper: "no",
        dishwasher: "no",
        latitude: 40.7196,
        longitude: -73.9581,
        vendorPayloadJSON: "{}",
        geocodePayloadJSON: "{}",
        commutePayloadJSON: "{}",
        routePolylineJSON: "{}",
        subwayPayloadJSON: "{}",
        poiPayloadJSON: "{}",
        subwayScoringPayloadJSON: "{}",
        poiScoringPayloadJSON: "{}",
        poiDisplayPayloadJSON: "{}",
        workflowStatus: "maybe",
        positiveTags: [],
        warningTags: [],
        shortNote: "Industrial loft with skyline views",
        detailedNote: "",
        layoutSpaceRating: 0,
        buildingCommonRating: 0,
        streetNoiseRating: 0,
        valueAfterSeeingRating: 0,
        mustHaveState: "unresolved",
        confidence: "medium",
        searchFitScore: 89,
        locationFit: 85,
        apartmentSpecFit: 82,
        computed: {
            commutePoints: 7,
            subwayPoints: 8,
            essentialsPoints: 8,
            commuteMinutes: 30,
            nearestSubwayMinutes: 7,
            withinTenMinSubway: true,
            nearbyLinesCount: 2,
            nearestGroceryMinutes: 4,
            nearestPharmacyMinutes: 6,
            essentialsNearbyCount: 10,
            displayContextStale: false,
            budgetPoints: 8,
            bedroomPoints: 5,
            bathroomPoints: 6,
            squareFootagePoints: 6,
            elevatorPoints: 5,
            laundryPoints: 6,
            dishwasherPoints: 0,
            doormanPoints: 0,
            liveInSuperPoints: 0,
            poiContext: {
                radiusMiles: 1,
                counts: {},
                nearestMinutes: {}
            }
        }
    }
]

export function readSavedApartments(): Apartment[] {
    if (typeof window === "undefined") return initialApartments
    try {
        const raw = window.localStorage.getItem("frontend-v2:demo-apartments")
        if (!raw) return initialApartments
        return JSON.parse(raw) as Apartment[]
    } catch {
        return initialApartments
    }
}

export function saveAsDemoData(data: Apartment[]): void {
    if (typeof window === "undefined") return
    try {
        window.localStorage.setItem(
            "frontend-v2:demo-apartments",
            JSON.stringify(data)
        )
    } catch {
        // storage full or unavailable — silently ignore
    }
}
