import { HttpResponse, http } from "msw"

// --- Seed data (backend-shaped) ---

const seedApartments = [
    {
        id: 1,
        addressInput: "201 W 72nd St",
        addressNormalized:
            "201 West 72nd Street, Manhattan, New York, NY 10023",
        listingUrl:
            "https://streeteasy.com/building/201-west-72nd-street-new_york/2b",
        sourceName: "StreetEasy",
        sourceListingId: "SE-2B",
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
        vendorPayloadJSON: "",
        geocodePayloadJSON: "",
        commutePayloadJSON: "",
        routePolylineJSON: "",
        subwayPayloadJSON: "",
        poiPayloadJSON: "",
        subwayScoringPayloadJSON: "",
        poiScoringPayloadJSON: "",
        poiDisplayPayloadJSON: "",
        workflowStatus: "shortlist",
        positiveTags: ["sunny living room", "strong layout"],
        warningTags: ["small second bedroom"],
        shortNote: "Best overall score with great amenities.",
        detailedNote:
            "Top pre-tour option. Doorman building with in-unit laundry and dishwasher.",
        layoutSpaceRating: 0,
        buildingCommonRating: 0,
        streetNoiseRating: 0,
        valueAfterSeeingRating: 0,
        mustHaveState: "matches",
        confidence: "high",
        searchFitScore: 94,
        locationFit: 45,
        apartmentSpecFit: 49,
        reviewAdjustment: null,
        finalDecisionScore: null,
        vendorRefreshedAt: null,
        geocodedAt: "2026-05-03T19:24:36Z",
        commuteRefreshedAt: null,
        subwayRefreshedAt: "2026-05-03T06:29:32Z",
        poiScoringRefreshedAt: null,
        poiDisplayRefreshedAt: null,
        poiRefreshedAt: null,
        reviewedAt: null,
        computed: {
            commutePoints: 35,
            subwayPoints: 20,
            essentialsPoints: 25,
            commuteMinutes: 22,
            nearestSubwayMinutes: 4,
            withinTenMinSubway: true,
            nearbyLinesCount: 3,
            nearestGroceryMinutes: 5,
            nearestPharmacyMinutes: 3,
            essentialsNearbyCount: 8,
            displayContextStale: false,
            budgetPoints: 34,
            bedroomPoints: 20,
            bathroomPoints: 15,
            squareFootagePoints: 18,
            elevatorPoints: 10,
            laundryPoints: 10,
            dishwasherPoints: 5,
            doormanPoints: 10,
            liveInSuperPoints: 5,
            poiContext: {
                radiusMiles: 1,
                counts: {},
                nearestMinutes: {}
            }
        }
    },
    {
        id: 2,
        addressInput: "145 Bergen St, Brooklyn, NY",
        addressNormalized:
            "145 Bergen Street, Boerum Hill, Brooklyn, New York, NY 11217",
        listingUrl: "https://example.com/listing/145-bergen",
        sourceName: "",
        sourceListingId: "",
        rent: 3950,
        bedrooms: 2,
        bathrooms: 1.5,
        squareFeet: 980,
        elevator: "yes",
        laundry: "in_building",
        doorman: "no",
        liveInSuper: "yes",
        dishwasher: "yes",
        latitude: 40.6858,
        longitude: -73.9877,
        vendorPayloadJSON: "",
        geocodePayloadJSON: "",
        commutePayloadJSON: "",
        routePolylineJSON: "",
        subwayPayloadJSON: "",
        poiPayloadJSON: "",
        subwayScoringPayloadJSON: "",
        poiScoringPayloadJSON: "",
        poiDisplayPayloadJSON: "",
        workflowStatus: "toured",
        positiveTags: ["spacious layout", "quiet street"],
        warningTags: [],
        shortNote: "Best value for space in Brooklyn.",
        detailedNote:
            "Visited last weekend. Layout is excellent and the street is surprisingly quiet for the area.",
        layoutSpaceRating: 4,
        buildingCommonRating: 3,
        streetNoiseRating: 4,
        valueAfterSeeingRating: 4,
        mustHaveState: "matches",
        confidence: "high",
        searchFitScore: 88,
        locationFit: 42,
        apartmentSpecFit: 46,
        reviewAdjustment: null,
        finalDecisionScore: 88,
        vendorRefreshedAt: null,
        geocodedAt: "2026-05-03T20:15:00Z",
        commuteRefreshedAt: "2026-05-03T20:16:00Z",
        subwayRefreshedAt: "2026-05-03T06:29:32Z",
        poiScoringRefreshedAt: null,
        poiDisplayRefreshedAt: null,
        poiRefreshedAt: null,
        reviewedAt: "2026-05-04T14:00:00Z",
        computed: {
            commutePoints: 30,
            subwayPoints: 15,
            essentialsPoints: 22,
            commuteMinutes: 28,
            nearestSubwayMinutes: 7,
            withinTenMinSubway: true,
            nearbyLinesCount: 2,
            nearestGroceryMinutes: 6,
            nearestPharmacyMinutes: 8,
            essentialsNearbyCount: 6,
            displayContextStale: false,
            budgetPoints: 35,
            bedroomPoints: 25,
            bathroomPoints: 18,
            squareFootagePoints: 20,
            elevatorPoints: 10,
            laundryPoints: 5,
            dishwasherPoints: 5,
            doormanPoints: 0,
            liveInSuperPoints: 5,
            poiContext: {
                radiusMiles: 1,
                counts: {},
                nearestMinutes: {}
            }
        }
    },
    {
        id: 3,
        addressInput: "30-15 34th St, Astoria, NY",
        addressNormalized:
            "30-15 34th Street, Astoria, Queens, New York, NY 11103",
        listingUrl:
            "https://streeteasy.com/building/30-15-34th-street-astoria/3a",
        sourceName: "StreetEasy",
        sourceListingId: "SE-3A",
        rent: 2800,
        bedrooms: 1,
        bathrooms: 1,
        squareFeet: 650,
        elevator: "no",
        laundry: "in_building",
        doorman: "no",
        liveInSuper: "no",
        dishwasher: "no",
        latitude: 40.7624,
        longitude: -73.9192,
        vendorPayloadJSON: "",
        geocodePayloadJSON: "",
        commutePayloadJSON: "",
        routePolylineJSON: "",
        subwayPayloadJSON: "",
        poiPayloadJSON: "",
        subwayScoringPayloadJSON: "",
        poiScoringPayloadJSON: "",
        poiDisplayPayloadJSON: "",
        workflowStatus: "maybe",
        positiveTags: ["affordable", "near park"],
        warningTags: ["walk-up", "no dishwasher"],
        shortNote: "Budget-friendly with great Astoria dining nearby.",
        detailedNote: "",
        layoutSpaceRating: 0,
        buildingCommonRating: 0,
        streetNoiseRating: 0,
        valueAfterSeeingRating: 0,
        mustHaveState: "unresolved",
        confidence: "medium",
        searchFitScore: 72,
        locationFit: 35,
        apartmentSpecFit: 37,
        reviewAdjustment: null,
        finalDecisionScore: null,
        vendorRefreshedAt: null,
        geocodedAt: "2026-05-03T19:30:00Z",
        commuteRefreshedAt: null,
        subwayRefreshedAt: null,
        poiScoringRefreshedAt: null,
        poiDisplayRefreshedAt: null,
        poiRefreshedAt: null,
        reviewedAt: null,
        computed: {
            commutePoints: 20,
            subwayPoints: 12,
            essentialsPoints: 18,
            commuteMinutes: 35,
            nearestSubwayMinutes: 8,
            withinTenMinSubway: true,
            nearbyLinesCount: 1,
            nearestGroceryMinutes: 4,
            nearestPharmacyMinutes: 6,
            essentialsNearbyCount: 5,
            displayContextStale: false,
            budgetPoints: 38,
            bedroomPoints: 20,
            bathroomPoints: 15,
            squareFootagePoints: 14,
            elevatorPoints: 0,
            laundryPoints: 5,
            dishwasherPoints: 0,
            doormanPoints: 0,
            liveInSuperPoints: 0,
            poiContext: {
                radiusMiles: 1,
                counts: {},
                nearestMinutes: {}
            }
        }
    },
    {
        id: 4,
        addressInput: "88 Greenwich St, New York, NY",
        addressNormalized:
            "88 Greenwich Street, Financial District, Manhattan, New York, NY 10006",
        listingUrl:
            "https://streeteasy.com/building/88-greenwich-street-new_york/14d",
        sourceName: "StreetEasy",
        sourceListingId: "SE-14D",
        rent: 5200,
        bedrooms: 0,
        bathrooms: 1,
        squareFeet: 510,
        elevator: "yes",
        laundry: "in_unit",
        doorman: "yes",
        liveInSuper: "yes",
        dishwasher: "yes",
        latitude: 40.7074,
        longitude: -74.0133,
        vendorPayloadJSON: "",
        geocodePayloadJSON: "",
        commutePayloadJSON: "",
        routePolylineJSON: "",
        subwayPayloadJSON: "",
        poiPayloadJSON: "",
        subwayScoringPayloadJSON: "",
        poiScoringPayloadJSON: "",
        poiDisplayPayloadJSON: "",
        workflowStatus: "new",
        positiveTags: ["luxury building", "river views"],
        warningTags: ["tiny", "expensive"],
        shortNote: "Luxury studio in FiDi with Hudson River views.",
        detailedNote: "",
        layoutSpaceRating: 0,
        buildingCommonRating: 0,
        streetNoiseRating: 0,
        valueAfterSeeingRating: 0,
        mustHaveState: "matches",
        confidence: "high",
        searchFitScore: 68,
        locationFit: 30,
        apartmentSpecFit: 38,
        reviewAdjustment: null,
        finalDecisionScore: null,
        vendorRefreshedAt: null,
        geocodedAt: "2026-05-04T10:00:00Z",
        commuteRefreshedAt: null,
        subwayRefreshedAt: null,
        poiScoringRefreshedAt: null,
        poiDisplayRefreshedAt: null,
        poiRefreshedAt: null,
        reviewedAt: null,
        computed: {
            commutePoints: 25,
            subwayPoints: 18,
            essentialsPoints: 20,
            commuteMinutes: 18,
            nearestSubwayMinutes: 3,
            withinTenMinSubway: true,
            nearbyLinesCount: 5,
            nearestGroceryMinutes: 4,
            nearestPharmacyMinutes: 2,
            essentialsNearbyCount: 10,
            displayContextStale: false,
            budgetPoints: 28,
            bedroomPoints: 10,
            bathroomPoints: 15,
            squareFootagePoints: 12,
            elevatorPoints: 10,
            laundryPoints: 10,
            dishwasherPoints: 5,
            doormanPoints: 10,
            liveInSuperPoints: 5,
            poiContext: {
                radiusMiles: 1,
                counts: {},
                nearestMinutes: {}
            }
        }
    },
    {
        id: 5,
        addressInput: "2296 Adam Clayton Powell Jr Blvd, New York, NY",
        addressNormalized:
            "2296 Adam Clayton Powell Junior Boulevard, Harlem, Manhattan, New York, NY 10030",
        listingUrl: "",
        sourceName: "",
        sourceListingId: "",
        rent: 3100,
        bedrooms: 2,
        bathrooms: 1,
        squareFeet: 850,
        elevator: "no",
        laundry: "none",
        doorman: "no",
        liveInSuper: "no",
        dishwasher: "no",
        latitude: 40.8135,
        longitude: -73.9452,
        vendorPayloadJSON: "",
        geocodePayloadJSON: "",
        commutePayloadJSON: "",
        routePolylineJSON: "",
        subwayPayloadJSON: "",
        poiPayloadJSON: "",
        subwayScoringPayloadJSON: "",
        poiScoringPayloadJSON: "",
        poiDisplayPayloadJSON: "",
        workflowStatus: "rejected",
        positiveTags: ["spacious", "low price per sqft"],
        warningTags: ["no laundry", "walk-up"],
        shortNote: "Huge 2BR but no amenities at all.",
        detailedNote:
            "Rejected due to lack of laundry and doorman. Great space for the price though.",
        layoutSpaceRating: 5,
        buildingCommonRating: 2,
        streetNoiseRating: 3,
        valueAfterSeeingRating: 3,
        mustHaveState: "unresolved",
        confidence: "medium",
        searchFitScore: 55,
        locationFit: 28,
        apartmentSpecFit: 27,
        reviewAdjustment: -5,
        finalDecisionScore: 50,
        vendorRefreshedAt: null,
        geocodedAt: "2026-05-03T18:00:00Z",
        commuteRefreshedAt: null,
        subwayRefreshedAt: null,
        poiScoringRefreshedAt: null,
        poiDisplayRefreshedAt: null,
        poiRefreshedAt: null,
        reviewedAt: "2026-05-04T10:00:00Z",
        computed: {
            commutePoints: 22,
            subwayPoints: 10,
            essentialsPoints: 15,
            commuteMinutes: 32,
            nearestSubwayMinutes: 9,
            withinTenMinSubway: true,
            nearbyLinesCount: 2,
            nearestGroceryMinutes: 7,
            nearestPharmacyMinutes: 5,
            essentialsNearbyCount: 4,
            displayContextStale: false,
            budgetPoints: 36,
            bedroomPoints: 25,
            bathroomPoints: 15,
            squareFootagePoints: 18,
            elevatorPoints: 0,
            laundryPoints: 0,
            dishwasherPoints: 0,
            doormanPoints: 0,
            liveInSuperPoints: 0,
            poiContext: {
                radiusMiles: 1,
                counts: {},
                nearestMinutes: {}
            }
        }
    },
    {
        id: 6,
        addressInput: "50 Bayard St, Brooklyn, NY",
        addressNormalized:
            "50 Bayard Street, Williamsburg, Brooklyn, New York, NY 11211",
        listingUrl:
            "https://streeteasy.com/building/50-bayard-street-brooklyn/5f",
        sourceName: "StreetEasy",
        sourceListingId: "SE-5F",
        rent: 3600,
        bedrooms: 1,
        bathrooms: 1,
        squareFeet: 680,
        elevator: "yes",
        laundry: "in_building",
        doorman: "no",
        liveInSuper: "no",
        dishwasher: "yes",
        latitude: 40.7188,
        longitude: -73.9589,
        vendorPayloadJSON: "",
        geocodePayloadJSON: "",
        commutePayloadJSON: "",
        routePolylineJSON: "",
        subwayPayloadJSON: "",
        poiPayloadJSON: "",
        subwayScoringPayloadJSON: "",
        poiScoringPayloadJSON: "",
        poiDisplayPayloadJSON: "",
        workflowStatus: "maybe",
        positiveTags: ["trendy neighborhood", "rooftop access"],
        warningTags: [],
        shortNote: "Great Williamsburg location with rooftop.",
        detailedNote: "",
        layoutSpaceRating: 0,
        buildingCommonRating: 0,
        streetNoiseRating: 0,
        valueAfterSeeingRating: 0,
        mustHaveState: "matches",
        confidence: "medium",
        searchFitScore: 79,
        locationFit: 40,
        apartmentSpecFit: 39,
        reviewAdjustment: null,
        finalDecisionScore: null,
        vendorRefreshedAt: null,
        geocodedAt: "2026-05-04T09:00:00Z",
        commuteRefreshedAt: null,
        subwayRefreshedAt: "2026-05-04T09:01:00Z",
        poiScoringRefreshedAt: null,
        poiDisplayRefreshedAt: null,
        poiRefreshedAt: null,
        reviewedAt: null,
        computed: {
            commutePoints: 28,
            subwayPoints: 14,
            essentialsPoints: 22,
            commuteMinutes: 26,
            nearestSubwayMinutes: 5,
            withinTenMinSubway: true,
            nearbyLinesCount: 1,
            nearestGroceryMinutes: 4,
            nearestPharmacyMinutes: 7,
            essentialsNearbyCount: 7,
            displayContextStale: false,
            budgetPoints: 33,
            bedroomPoints: 20,
            bathroomPoints: 15,
            squareFootagePoints: 15,
            elevatorPoints: 10,
            laundryPoints: 5,
            dishwasherPoints: 5,
            doormanPoints: 0,
            liveInSuperPoints: 0,
            poiContext: {
                radiusMiles: 1,
                counts: {},
                nearestMinutes: {}
            }
        }
    },
    {
        id: 7,
        addressInput: "211 E 2nd St, New York, NY",
        addressNormalized:
            "211 East 2nd Street, East Village, Manhattan, New York, NY 10009",
        listingUrl: "",
        sourceName: "",
        sourceListingId: "",
        rent: 3400,
        bedrooms: 0,
        bathrooms: 1,
        squareFeet: 450,
        elevator: "no",
        laundry: "none",
        doorman: "no",
        liveInSuper: "no",
        dishwasher: "no",
        latitude: 40.7223,
        longitude: -73.9812,
        vendorPayloadJSON: "",
        geocodePayloadJSON: "",
        commutePayloadJSON: "",
        routePolylineJSON: "",
        subwayPayloadJSON: "",
        poiPayloadJSON: "",
        subwayScoringPayloadJSON: "",
        poiScoringPayloadJSON: "",
        poiDisplayPayloadJSON: "",
        workflowStatus: "new",
        positiveTags: ["prime location", "restaurant scene"],
        warningTags: ["walk-up", "no laundry"],
        shortNote: "Classic East Village walk-up — all about the location.",
        detailedNote: "",
        layoutSpaceRating: 0,
        buildingCommonRating: 0,
        streetNoiseRating: 0,
        valueAfterSeeingRating: 0,
        mustHaveState: "unresolved",
        confidence: "medium",
        searchFitScore: 63,
        locationFit: 38,
        apartmentSpecFit: 25,
        reviewAdjustment: null,
        finalDecisionScore: null,
        vendorRefreshedAt: null,
        geocodedAt: "2026-05-04T08:00:00Z",
        commuteRefreshedAt: null,
        subwayRefreshedAt: null,
        poiScoringRefreshedAt: null,
        poiDisplayRefreshedAt: null,
        poiRefreshedAt: null,
        reviewedAt: null,
        computed: {
            commutePoints: 26,
            subwayPoints: 16,
            essentialsPoints: 24,
            commuteMinutes: 20,
            nearestSubwayMinutes: 6,
            withinTenMinSubway: true,
            nearbyLinesCount: 2,
            nearestGroceryMinutes: 3,
            nearestPharmacyMinutes: 4,
            essentialsNearbyCount: 9,
            displayContextStale: false,
            budgetPoints: 32,
            bedroomPoints: 10,
            bathroomPoints: 15,
            squareFootagePoints: 10,
            elevatorPoints: 0,
            laundryPoints: 0,
            dishwasherPoints: 0,
            doormanPoints: 0,
            liveInSuperPoints: 0,
            poiContext: {
                radiusMiles: 1,
                counts: {},
                nearestMinutes: {}
            }
        }
    },
    {
        id: 8,
        addressInput: "455 Central Park W, New York, NY",
        addressNormalized:
            "455 Central Park West, Upper West Side, Manhattan, New York, NY 10025",
        listingUrl:
            "https://streeteasy.com/building/455-central-park-west-new_york/12a",
        sourceName: "StreetEasy",
        sourceListingId: "SE-12A",
        rent: 5800,
        bedrooms: 2,
        bathrooms: 2,
        squareFeet: 1100,
        elevator: "yes",
        laundry: "in_unit",
        doorman: "yes",
        liveInSuper: "yes",
        dishwasher: "yes",
        latitude: 40.7962,
        longitude: -73.9605,
        vendorPayloadJSON: "",
        geocodePayloadJSON: "",
        commutePayloadJSON: "",
        routePolylineJSON: "",
        subwayPayloadJSON: "",
        poiPayloadJSON: "",
        subwayScoringPayloadJSON: "",
        poiScoringPayloadJSON: "",
        poiDisplayPayloadJSON: "",
        workflowStatus: "new",
        positiveTags: ["Central Park views", "luxury building"],
        warningTags: ["over budget"],
        shortNote: "Dream apartment overlooking Central Park.",
        detailedNote: "",
        layoutSpaceRating: 0,
        buildingCommonRating: 0,
        streetNoiseRating: 0,
        valueAfterSeeingRating: 0,
        mustHaveState: "matches",
        confidence: "high",
        searchFitScore: 82,
        locationFit: 48,
        apartmentSpecFit: 34,
        reviewAdjustment: null,
        finalDecisionScore: null,
        vendorRefreshedAt: null,
        geocodedAt: "2026-05-04T11:00:00Z",
        commuteRefreshedAt: null,
        subwayRefreshedAt: "2026-05-04T11:01:00Z",
        poiScoringRefreshedAt: null,
        poiDisplayRefreshedAt: null,
        poiRefreshedAt: null,
        reviewedAt: null,
        computed: {
            commutePoints: 32,
            subwayPoints: 16,
            essentialsPoints: 20,
            commuteMinutes: 25,
            nearestSubwayMinutes: 5,
            withinTenMinSubway: true,
            nearbyLinesCount: 2,
            nearestGroceryMinutes: 6,
            nearestPharmacyMinutes: 5,
            essentialsNearbyCount: 6,
            displayContextStale: false,
            budgetPoints: 26,
            bedroomPoints: 25,
            bathroomPoints: 20,
            squareFootagePoints: 22,
            elevatorPoints: 10,
            laundryPoints: 10,
            dishwasherPoints: 5,
            doormanPoints: 10,
            liveInSuperPoints: 5,
            poiContext: {
                radiusMiles: 1,
                counts: {},
                nearestMinutes: {}
            }
        }
    }
]

const seedScoring = {
    budgetMin: 2500,
    budgetMax: 4000,
    squareFeetMin: 600,
    squareFeetIdeal: 1000,
    bedroomsMin: 2,
    bedroomsMax: 3,
    bathroomsMin: 1.5,
    bathroomsMax: 2,
    elevatorImportance: "must_have" as const,
    laundryImportance: "nice_to_have" as const,
    laundryInUnitPreferred: true,
    doormanImportance: "dont_care" as const,
    liveInSuperImportance: "dont_care" as const,
    dishwasherImportance: "nice_to_have" as const,
    poiRadiusMiles: 1,
    commuteDestination: "",
    commuteArriveByHour: 9,
    commuteArriveByMinute: 0
}

let nextId = 100

export function resetSeedData() {
    nextId = 100
}

// --- Handlers ---

export const handlers = [
    // GET /api/apartments — list all
    http.get("http://localhost:8000/api/apartments", () => {
        return HttpResponse.json({ data: seedApartments })
    }),

    // GET /api/apartments/:id — single
    http.get("http://localhost:8000/api/apartments/:id", ({ params }) => {
        const apt = seedApartments.find(a => String(a.id) === params.id)
        if (!apt) return new HttpResponse(null, { status: 404 })
        return HttpResponse.json({ data: apt })
    }),

    // POST /api/apartments — create
    http.post("http://localhost:8000/api/apartments", async ({ request }) => {
        const body = (await request.json()) as Record<string, unknown>
        const created = {
            ...seedApartments[0],
            id: nextId++,
            addressInput: (body.addressInput as string) ?? "",
            listingUrl: (body.listingUrl as string) ?? "",
            rent: (body.rent as number) ?? 0,
            bedrooms: (body.bedrooms as number) ?? 0,
            bathrooms: (body.bathrooms as number) ?? 0,
            squareFeet: (body.squareFeet as number) ?? 0,
            shortNote: (body.shortNote as string) ?? "",
            searchFitScore: 0,
            workflowStatus: "new"
        }
        seedApartments.push(created)
        return HttpResponse.json({ data: created }, { status: 201 })
    }),

    // PATCH /api/apartments/:id — update
    http.patch(
        "http://localhost:8000/api/apartments/:id",
        async ({ request, params }) => {
            const body = (await request.json()) as Record<string, unknown>
            const existing = seedApartments.find(
                a => String(a.id) === params.id
            )
            if (!existing) return new HttpResponse(null, { status: 404 })

            const updated = {
                ...existing,
                addressInput:
                    (body.addressInput as string) ?? existing.addressInput,
                rent: (body.rent as number) ?? existing.rent,
                shortNote: (body.shortNote as string) ?? existing.shortNote
            }
            return HttpResponse.json({ data: updated })
        }
    ),

    // POST /api/apartments/refresh — batch refresh (now returns 202)
    http.post("http://localhost:8000/api/apartments/refresh", async () => {
        return HttpResponse.json({ data: { accepted: true } }, { status: 202 })
    }),

    // POST /api/apartments/:id/refresh — single refresh (returns 202 or 409)
    http.post(
        "http://localhost:8000/api/apartments/:id/refresh",
        ({ params }) => {
            const apt = seedApartments.find(a => String(a.id) === params.id)
            if (!apt) return new HttpResponse(null, { status: 404 })
            return HttpResponse.json(
                { data: { accepted: true } },
                { status: 202 }
            )
        }
    ),

    // GET /api/apartments/:id/status — lightweight polling endpoint
    http.get(
        "http://localhost:8000/api/apartments/:id/status",
        ({ params }) => {
            const apt = seedApartments.find(a => String(a.id) === params.id)
            if (!apt) return new HttpResponse(null, { status: 404 })
            return HttpResponse.json({
                data: { id: apt.id, refresh_status: "idle" }
            })
        }
    ),

    // PATCH /api/apartments/:id/review — review
    http.patch(
        "http://localhost:8000/api/apartments/:id/review",
        async ({ request, params }) => {
            const body = (await request.json()) as Record<string, unknown>
            const apt = seedApartments.find(a => String(a.id) === params.id)
            if (!apt) return new HttpResponse(null, { status: 404 })
            const updated = {
                ...apt,
                layoutSpaceRating:
                    (body.layoutSpaceRating as number) ?? apt.layoutSpaceRating,
                buildingCommonRating:
                    (body.buildingCommonRating as number) ??
                    apt.buildingCommonRating,
                streetNoiseRating:
                    (body.streetNoiseRating as number) ?? apt.streetNoiseRating,
                valueAfterSeeingRating:
                    (body.valueAfterSeeingRating as number) ??
                    apt.valueAfterSeeingRating,
                workflowStatus:
                    (body.workflowStatus as string) ?? apt.workflowStatus,
                positiveTags:
                    (body.positiveTags as string[]) ?? apt.positiveTags,
                warningTags: (body.warningTags as string[]) ?? apt.warningTags,
                shortNote: (body.shortNote as string) ?? apt.shortNote,
                detailedNote: (body.detailedNote as string) ?? apt.detailedNote
            }
            return HttpResponse.json({ data: updated })
        }
    ),

    // GET /api/map-data
    http.get("http://localhost:8000/api/map-data", () => {
        return HttpResponse.json({
            data: {
                data: seedApartments.map(a => ({
                    id: a.id,
                    addressInput: a.addressInput,
                    latitude: a.latitude,
                    longitude: a.longitude,
                    finalDecisionScore: a.searchFitScore,
                    commuteMinutes: a.computed.commuteMinutes,
                    POIDisplayRefreshedAt: null,
                    CommuteRefreshedAt: null,
                    GeocodedAt: null,
                    poiPoints: [],
                    routePolyline: null
                })),
                requestedApartmentIds: seedApartments.map(a => a.id),
                missingApartmentIds: []
            }
        })
    }),

    // GET /api/scoring
    http.get("http://localhost:8000/api/scoring", () => {
        return HttpResponse.json({ data: seedScoring })
    }),

    // PUT /api/scoring
    http.put("http://localhost:8000/api/scoring", async ({ request }) => {
        const body = (await request.json()) as Record<string, unknown>
        return HttpResponse.json({ data: { ...seedScoring, ...body } })
    }),

    // POST /api/telemetry — fire and forget
    http.post("http://localhost:8000/api/telemetry", () => {
        return HttpResponse.json({ data: { ok: true } })
    })
]
