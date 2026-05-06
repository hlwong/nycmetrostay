import { HttpResponse, http } from "msw"

// --- Seed data (backend-shaped) ---

const seedApartments = [
    {
        id: 1,
        addressInput: "201 W 72nd St",
        addressNormalized:
            "201 West 72nd Street, Manhattan, New York, NY 10023",
        listingUrl: "https://example.com/201-w72",
        sourceName: "",
        sourceListingId: "",
        rent: 4650,
        bedrooms: 1,
        bathrooms: 1,
        squareFeet: 720,
        elevator: "yes",
        laundry: "in_unit",
        doorman: "yes",
        liveInSuper: "unknown",
        dishwasher: "yes",
        latitude: 40.7789,
        longitude: -73.9815,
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
        positiveTags: [],
        warningTags: [],
        shortNote: "Doorman building with great light.",
        detailedNote: "",
        layoutSpaceRating: 0,
        buildingCommonRating: 0,
        streetNoiseRating: 0,
        valueAfterSeeingRating: 0,
        mustHaveState: "matches",
        confidence: "high",
        searchFitScore: 94,
        locationFit: 75,
        apartmentSpecFit: 80,
        reviewAdjustment: null,
        finalDecisionScore: null,
        vendorRefreshedAt: null,
        geocodedAt: null,
        commuteRefreshedAt: null,
        subwayRefreshedAt: null,
        poiScoringRefreshedAt: null,
        poiDisplayRefreshedAt: null,
        poiRefreshedAt: null,
        reviewedAt: null,
        computed: {
            commutePoints: 30,
            subwayPoints: 20,
            essentialsPoints: 25,
            commuteMinutes: 25,
            nearestSubwayMinutes: 4,
            withinTenMinSubway: true,
            nearbyLinesCount: 3,
            nearestGroceryMinutes: 5,
            nearestPharmacyMinutes: 3,
            essentialsNearbyCount: 8,
            displayContextStale: false,
            budgetPoints: 35,
            bedroomPoints: 20,
            bathroomPoints: 15,
            squareFootagePoints: 18,
            elevatorPoints: 10,
            laundryPoints: 10,
            dishwasherPoints: 5,
            doormanPoints: 10,
            liveInSuperPoints: 0,
            poiContext: { radiusMiles: 1, counts: {}, nearestMinutes: {} }
        }
    },
    {
        id: 2,
        addressInput: "118 Wythe Ave",
        addressNormalized: "118 Wythe Avenue, Brooklyn, New York, NY 11249",
        listingUrl: "",
        sourceName: "",
        sourceListingId: "",
        rent: 3980,
        bedrooms: 0,
        bathrooms: 1,
        squareFeet: 560,
        elevator: "yes",
        laundry: "in_building",
        doorman: "no",
        liveInSuper: "unknown",
        dishwasher: "no",
        latitude: 40.7196,
        longitude: -73.9581,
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
        positiveTags: [],
        warningTags: [],
        shortNote: "Trendy location with lots of dining.",
        detailedNote: "",
        layoutSpaceRating: 0,
        buildingCommonRating: 0,
        streetNoiseRating: 0,
        valueAfterSeeingRating: 0,
        mustHaveState: "unresolved",
        confidence: "medium",
        searchFitScore: 89,
        locationFit: 70,
        apartmentSpecFit: 65,
        reviewAdjustment: null,
        finalDecisionScore: null,
        vendorRefreshedAt: null,
        geocodedAt: null,
        commuteRefreshedAt: null,
        subwayRefreshedAt: null,
        poiScoringRefreshedAt: null,
        poiDisplayRefreshedAt: null,
        poiRefreshedAt: null,
        reviewedAt: null,
        computed: {
            commutePoints: 28,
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
            budgetPoints: 32,
            bedroomPoints: 15,
            bathroomPoints: 15,
            squareFootagePoints: 14,
            elevatorPoints: 10,
            laundryPoints: 5,
            dishwasherPoints: 0,
            doormanPoints: 0,
            liveInSuperPoints: 0,
            poiContext: { radiusMiles: 1, counts: {}, nearestMinutes: {} }
        }
    },
    {
        id: 3,
        addressInput: "44-12 23rd St",
        addressNormalized: "44-12 23rd Street, Queens, New York, NY 11101",
        listingUrl: "",
        sourceName: "",
        sourceListingId: "",
        rent: 3310,
        bedrooms: 1,
        bathrooms: 1,
        squareFeet: 640,
        elevator: "no",
        laundry: "in_building",
        doorman: "no",
        liveInSuper: "no",
        dishwasher: "yes",
        latitude: 40.7532,
        longitude: -73.9352,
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
        positiveTags: [],
        warningTags: [],
        shortNote: "Quiet residential street.",
        detailedNote: "",
        layoutSpaceRating: 0,
        buildingCommonRating: 0,
        streetNoiseRating: 0,
        valueAfterSeeingRating: 0,
        mustHaveState: "matches",
        confidence: "high",
        searchFitScore: 86,
        locationFit: 60,
        apartmentSpecFit: 72,
        reviewAdjustment: null,
        finalDecisionScore: null,
        vendorRefreshedAt: null,
        geocodedAt: null,
        commuteRefreshedAt: null,
        subwayRefreshedAt: null,
        poiScoringRefreshedAt: null,
        poiDisplayRefreshedAt: null,
        poiRefreshedAt: null,
        reviewedAt: null,
        computed: {
            commutePoints: 22,
            subwayPoints: 15,
            essentialsPoints: 23,
            commuteMinutes: 32,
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
            squareFootagePoints: 16,
            elevatorPoints: 0,
            laundryPoints: 5,
            dishwasherPoints: 5,
            doormanPoints: 0,
            liveInSuperPoints: 0,
            poiContext: { radiusMiles: 1, counts: {}, nearestMinutes: {} }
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

    // POST /api/apartments/refresh — batch refresh
    http.post(
        "http://localhost:8000/api/apartments/refresh",
        async ({ request }) => {
            const body = (await request.json()) as { apartmentIds: number[] }
            const results = (body.apartmentIds ?? []).map(id => {
                const apt = seedApartments.find(a => a.id === id)
                return {
                    id,
                    success: apt != null,
                    apartment: apt ?? null,
                    error: apt == null ? "not found" : undefined
                }
            })
            return HttpResponse.json({ data: results })
        }
    ),

    // POST /api/apartments/:id/refresh — single refresh
    http.post(
        "http://localhost:8000/api/apartments/:id/refresh",
        ({ params }) => {
            const apt = seedApartments.find(a => String(a.id) === params.id)
            if (!apt) return new HttpResponse(null, { status: 404 })
            return HttpResponse.json({ data: apt })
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
