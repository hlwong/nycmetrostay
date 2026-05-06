import { http, HttpResponse } from "msw"

// --- Seed data ---

const seedApartments = [
    {
        id: 1,
        addressInput: "201 W 72nd St",
        listingUrl: "https://example.com/201-w72",
        neighborhood: "Upper West Side",
        lat: 40.7789,
        lng: -73.9815,
        rent: 4650,
        beds: 1,
        baths: 1,
        sqft: 720,
        score: 94,
        transitSummary: "4 min to 72 St",
        status: "Active",
        note: "Doorman building with great light.",
        amenities: ["Doorman", "Laundry", "Pets", "Elevator"],
        nearbyStops: [],
        commuteData: null,
    },
    {
        id: 2,
        addressInput: "118 Wythe Ave",
        listingUrl: "",
        neighborhood: "Williamsburg",
        lat: 40.7196,
        lng: -73.9581,
        rent: 3980,
        beds: 0,
        baths: 1,
        sqft: 560,
        score: 89,
        transitSummary: "7 min to Bedford Ave",
        status: "Active",
        note: "Trendy location with lots of dining.",
        amenities: ["Elevator", "Pets"],
        nearbyStops: [],
        commuteData: null,
    },
    {
        id: 3,
        addressInput: "44-12 23rd St",
        listingUrl: "",
        neighborhood: "Astoria",
        lat: 40.7532,
        lng: -73.9352,
        rent: 3310,
        beds: 1,
        baths: 1,
        sqft: 640,
        score: 86,
        transitSummary: "8 min to Broadway",
        status: "Active",
        note: "Quiet residential street.",
        amenities: ["Laundry"],
        nearbyStops: [],
        commuteData: null,
    },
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
    commuteArriveByMinute: 0,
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
            id: nextId++,
            addressInput: (body.addressInput as string) ?? "",
            listingUrl: (body.listingUrl as string) ?? "",
            rent: (body.rent as number) ?? 0,
            beds: (body.beds as number) ?? 0,
            baths: (body.baths as number) ?? 0,
            sqft: (body.sqft as number) ?? 0,
            score: 0,
            transitSummary: "",
            status: "Active",
            note: (body.shortNote as string) ?? "",
            amenities: [],
            nearbyStops: [],
            commuteData: null,
            lat: 40.7306,
            lng: -73.9967,
            neighborhood: "",
        }
        return HttpResponse.json({ data: created }, { status: 201 })
    }),

    // PATCH /api/apartments — update (matched by addressInput in body)
    http.patch("http://localhost:8000/api/apartments", async ({ request }) => {
        const body = (await request.json()) as Record<string, unknown>
        const normalizedAddress = String(body.addressInput ?? "").trim().toLowerCase()
        const existing = seedApartments.find(
            a => a.addressInput.trim().toLowerCase() === normalizedAddress
        )
        if (!existing) return new HttpResponse(null, { status: 404 })

        const updated = {
            ...existing,
            addressInput: (body.addressInput as string) ?? existing.addressInput,
            rent: (body.rent as number) ?? existing.rent,
            note: (body.shortNote as string) ?? existing.note,
        }
        return HttpResponse.json({ data: updated })
    }),

    // POST /api/apartments/refresh — batch refresh
    http.post("http://localhost:8000/api/apartments/refresh", async ({ request }) => {
        const body = (await request.json()) as { apartmentIds: number[] }
        const results = (body.apartmentIds ?? []).map(id => ({
            apartmentId: id,
            newScore: 85,
        }))
        return HttpResponse.json({ data: results })
    }),

    // GET /api/map-data
    http.get("http://localhost:8000/api/map-data", () => {
        return HttpResponse.json({
            data: {
                apartments: seedApartments.map(a => ({
                    id: a.id,
                    addressInput: a.addressInput,
                    lat: a.lat,
                    lng: a.lng,
                })),
                transitStops: [],
            },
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
    }),
]
