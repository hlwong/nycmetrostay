// =============================================================================
// Shared mock Apartment factory for tests.
// Use createMockApartment(overrides?) to build Go-backend-shaped apartment objects.
// =============================================================================

import type { Apartment } from "@/types"

export function createMockApartment(
    overrides: Partial<Apartment> = {}
): Apartment {
    return {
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
        shortNote: "",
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
        },
        ...overrides
    }
}
