import { generateMockNearbyPOIs } from "@/components/map/mock-poi-data"
import type { Apartment } from "@/types"

export const initialApartments: Apartment[] = [
    {
        id: "uws-201",
        address: "201 W 72nd St",
        neighborhood: "Upper West Side",
        rent: 4650,
        beds: "1 bed",
        baths: "1 bath",
        sqft: 720,
        score: 94,
        status: "Top match",
        transit: "4 min to 72 St",
        note: "Doorman line with fast daylight and a clean one-bedroom layout.",
        amenities: ["Doorman", "Laundry", "Pets", "Elevator"],
        lat: 40.7789,
        lng: -73.9815,
        nearbyPOIs: generateMockNearbyPOIs(40.7789, -73.9815)
    },
    {
        id: "bk-118",
        address: "118 Wythe Ave",
        neighborhood: "Williamsburg",
        rent: 3980,
        beds: "Studio",
        baths: "1 bath",
        sqft: 560,
        score: 89,
        status: "Good value",
        transit: "7 min to Bedford Ave",
        note: "Compact but well-finished loft-style studio with skyline exposure.",
        amenities: ["Gym", "Roof deck", "Pets", "Package room"],
        lat: 40.7215,
        lng: -73.9633,
        nearbyPOIs: generateMockNearbyPOIs(40.7215, -73.9633)
    },
    {
        id: "ast-44",
        address: "44-12 23rd St",
        neighborhood: "Astoria",
        rent: 3310,
        beds: "1 bed",
        baths: "1 bath",
        sqft: 640,
        score: 86,
        status: "Fast move",
        transit: "6 min to N/W",
        note: "A calmer outer-borough option with more space and lower monthly burn.",
        amenities: ["Dishwasher", "Laundry", "Elevator", "Bike room"],
        lat: 40.7531,
        lng: -73.9296,
        nearbyPOIs: generateMockNearbyPOIs(40.7531, -73.9296)
    },
    {
        id: "lic-27",
        address: "27-17 42nd Rd",
        neighborhood: "Long Island City",
        rent: 5125,
        beds: "2 bed",
        baths: "2 bath",
        sqft: 940,
        score: 92,
        status: "Shared option",
        transit: "8 min to Court Sq",
        note: "Best for comparing a two-bedroom share against a higher-rent solo plan.",
        amenities: ["Concierge", "Laundry", "Terrace", "Storage"],
        lat: 40.7512,
        lng: -73.9402,
        nearbyPOIs: generateMockNearbyPOIs(40.7512, -73.9402)
    },
    {
        id: "ev-92",
        address: "92 E 7th St",
        neighborhood: "East Village",
        rent: 4285,
        beds: "1 bed",
        baths: "1 bath",
        sqft: 590,
        score: 90,
        status: "Walkable",
        transit: "5 min to Astor Pl",
        note: "Good walk-up alternative with better street texture and nightlife access.",
        amenities: ["Laundry", "Pets", "Virtual doorman", "Storage"],
        lat: 40.7265,
        lng: -73.9841,
        nearbyPOIs: generateMockNearbyPOIs(40.7265, -73.9841)
    },
    {
        id: "hle-85",
        address: "85 St Nicholas Ave",
        neighborhood: "Harlem",
        rent: 2400,
        beds: "Studio",
        baths: "1 bath",
        sqft: 420,
        score: 15,
        status: "Budget",
        transit: "5 min to 125 St",
        note: "A starter option in a transitional block — high potential but needs work.",
        amenities: ["Laundry"],
        lat: 40.8087,
        lng: -73.9524,
        nearbyPOIs: generateMockNearbyPOIs(40.8087, -73.9524)
    },
    {
        id: "bx-321",
        address: "321 Grand Concourse",
        neighborhood: "Bronx",
        rent: 1900,
        beds: "1 bed",
        baths: "1 bath",
        sqft: 680,
        score: 35,
        status: "Growing area",
        transit: "3 min to 167 St",
        note: "Under-renovation pre-war with new appliances. Keep an eye on the area.",
        amenities: ["Elevator", "Laundry"],
        lat: 40.8343,
        lng: -73.9223,
        nearbyPOIs: generateMockNearbyPOIs(40.8343, -73.9223)
    },
    {
        id: "bk-455",
        address: "455 Nostrand Ave",
        neighborhood: "Bedford-Stuyvesant",
        rent: 2800,
        beds: "1 bed",
        baths: "1 bath",
        sqft: 580,
        score: 55,
        status: "Up-and-coming",
        transit: "4 min to Nostrand Ave",
        note: "Solid brownstone unit with good transit access and rising neighborhood scores.",
        amenities: ["Laundry", "Pets"],
        lat: 40.6825,
        lng: -73.9502,
        nearbyPOIs: generateMockNearbyPOIs(40.6825, -73.9502)
    },
    {
        id: "uq-31",
        address: "31-25 34th St",
        neighborhood: "Astoria",
        rent: 3500,
        beds: "2 bed",
        baths: "1 bath",
        sqft: 780,
        score: 75,
        status: "Solid find",
        transit: "2 min to 36 Ave",
        note: "Decent two-bedroom in a quiet pocket of Astoria. Good value for the space.",
        amenities: ["Laundry", "Dishwasher", "Gym"],
        lat: 40.7587,
        lng: -73.9208,
        nearbyPOIs: generateMockNearbyPOIs(40.7587, -73.9208)
    }
]

// =============================================================================
// localStorage helpers for demo/fallback apartment data
// =============================================================================

const DEMO_DATA_STORAGE_KEY = "frontend-v2:demo-apartments"

/** Read saved apartments from localStorage; returns initialApartments as default. */
export function readSavedApartments(): Apartment[] {
    if (typeof window === "undefined") return initialApartments

    try {
        const raw = window.localStorage.getItem(DEMO_DATA_STORAGE_KEY)
        if (!raw) return initialApartments
        return JSON.parse(raw) as Apartment[]
    } catch {
        return initialApartments
    }
}

/** Persist apartment data to localStorage for offline/fallback use. */
export function saveAsDemoData(data: Apartment[]): void {
    if (typeof window === "undefined") return
    try {
        window.localStorage.setItem(DEMO_DATA_STORAGE_KEY, JSON.stringify(data))
    } catch {
        /* storage full — silently ignore */
    }
}
