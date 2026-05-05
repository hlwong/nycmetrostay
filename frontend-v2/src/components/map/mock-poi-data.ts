import type { NearbyPOI, POICategory } from "@/types"

type CoordRange = {
    minLat: number
    maxLat: number
    minLng: number
    maxLng: number
}

type StationCluster = {
    range: CoordRange
    stations: Array<{ name: string; lat: number; lng: number }>
}

// Station clusters covering NYC areas where sample apartments are located.
// Each cluster maps a coordinate range to real subway station names/positions.
const STATION_CLUSTERS: StationCluster[] = [
    {
        range: { minLat: 40.77, maxLat: 40.79, minLng: -73.99, maxLng: -73.97 },
        stations: [
            { name: "72 St", lat: 40.7789, lng: -73.982 },
            { name: "66 St-Lincoln Center", lat: 40.7735, lng: -73.9824 },
            { name: "59 St-Columbus Circle", lat: 40.7682, lng: -73.9819 }
        ]
    },
    {
        range: { minLat: 40.71, maxLat: 40.73, minLng: -73.97, maxLng: -73.95 },
        stations: [
            { name: "Bedford Ave", lat: 40.721, lng: -73.9567 },
            { name: "Lorimer St", lat: 40.7141, lng: -73.9503 },
            { name: "Metropolitan Ave", lat: 40.713, lng: -73.9514 }
        ]
    },
    {
        range: { minLat: 40.74, maxLat: 40.76, minLng: -73.94, maxLng: -73.92 },
        stations: [
            { name: "36 St", lat: 40.752, lng: -73.9289 },
            { name: "Queens Plaza", lat: 40.7489, lng: -73.9375 },
            { name: "21 St-Queensbridge", lat: 40.7543, lng: -73.9423 }
        ]
    },
    {
        range: { minLat: 40.74, maxLat: 40.76, minLng: -73.96, maxLng: -73.94 },
        stations: [
            { name: "Court Sq", lat: 40.7466, lng: -73.9455 },
            { name: "Queensboro Plaza", lat: 40.7507, lng: -73.9405 },
            { name: "Vernon Blvd-Jackson Ave", lat: 40.7427, lng: -73.9538 }
        ]
    },
    {
        range: { minLat: 40.72, maxLat: 40.74, minLng: -73.99, maxLng: -73.97 },
        stations: [
            { name: "Astor Pl", lat: 40.73, lng: -73.9907 },
            { name: "14 St-Union Sq", lat: 40.7352, lng: -73.9898 },
            { name: "8 St-NYU", lat: 40.7308, lng: -73.9924 }
        ]
    },
    {
        range: { minLat: 40.67, maxLat: 40.69, minLng: -73.96, maxLng: -73.94 },
        stations: [
            { name: "Franklin Ave", lat: 40.6814, lng: -73.9558 },
            { name: "Nostrand Ave", lat: 40.6803, lng: -73.9497 },
            { name: "Kingston Ave", lat: 40.679, lng: -73.9415 }
        ]
    },
    {
        range: { minLat: 40.8, maxLat: 40.84, minLng: -73.94, maxLng: -73.92 },
        stations: [
            { name: "125 St", lat: 40.8074, lng: -73.937 },
            { name: "116 St", lat: 40.8147, lng: -73.938 },
            { name: "135 St", lat: 40.8178, lng: -73.9349 }
        ]
    },
    {
        range: { minLat: 40.75, maxLat: 40.76, minLng: -73.93, maxLng: -73.92 },
        stations: [
            { name: "Northern Blvd", lat: 40.7542, lng: -73.9213 },
            { name: "46 St", lat: 40.7569, lng: -73.918 },
            { name: "Steinway St", lat: 40.7587, lng: -73.9208 }
        ]
    }
]

const DINING_NAMES = [
    "Joe's Pizza",
    "Russ & Daughters",
    "Levain Bakery",
    "Katz's Delicatessen",
    "Di Fara Pizza",
    "Peter Luger",
    "Ippudo NY",
    "Momofuku Noodle Bar",
    "Shake Shack",
    "Los Tacos No.1",
    "Magnolia Bakery",
    "Carbone"
]

const SHOPPING_NAMES = [
    "Whole Foods Market",
    "Target",
    "CVS Pharmacy",
    "Trader Joe's",
    "Duane Reade",
    "Muji",
    "Uniqlo",
    "The Strand",
    "Zara"
]

const PARKS_NAMES = [
    "Community Garden",
    "Playground",
    "Dog Run",
    "Pocket Park",
    "Basketball Court",
    "Greenmarket"
]

const HEALTHCARE_NAMES = [
    "Urgent Care",
    "Pharmacy",
    "Dental Clinic",
    "Pediatrics",
    "Eye Care Center",
    "Physical Therapy"
]

function pseudoRandom(seed: number): () => number {
    let state = seed
    return () => {
        state = (state * 16807 + 0) % 2147483647
        return state / 2147483647
    }
}

function shuffleAndPick<T>(items: T[], count: number, rng: () => number): T[] {
    const pool = [...items]
    // Fisher-Yates shuffle using seeded rng
    for (let i = pool.length - 1; i > 0; i--) {
        const j = Math.floor(rng() * (i + 1))
        ;[pool[i], pool[j]] = [pool[j], pool[i]]
    }
    return pool.slice(0, Math.min(count, pool.length))
}

function haversine(
    lat1: number,
    lng1: number,
    lat2: number,
    lng2: number
): number {
    const R = 6371000 // Earth radius in meters
    const dLat = ((lat2 - lat1) * Math.PI) / 180
    const dLng = ((lng2 - lng1) * Math.PI) / 180
    const a =
        Math.sin(dLat / 2) ** 2 +
        Math.cos((lat1 * Math.PI) / 180) *
            Math.cos((lat2 * Math.PI) / 180) *
            Math.sin(dLng / 2) ** 2
    return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
}

export function generateMockNearbyPOIs(lat: number, lng: number): NearbyPOI[] {
    const seed = Math.round(lat * 100) * 10000 + Math.round(lng * 100)
    const rng = pseudoRandom(Math.abs(seed))

    const result: NearbyPOI[] = []

    // ── Transit: find matching station cluster ──
    const cluster = STATION_CLUSTERS.find(
        c =>
            lat >= c.range.minLat &&
            lat <= c.range.maxLat &&
            lng >= c.range.minLng &&
            lng <= c.range.maxLng
    )

    if (cluster) {
        // Include all stations at various distances
        for (const station of cluster.stations) {
            const dist = Math.round(
                haversine(lat, lng, station.lat, station.lng)
            )
            // Scale distance to make it feel tier-appropriate:
            // closest station is ~200m, others spread up to ~1200m
            const normalizedDist = Math.max(
                150,
                Math.round(dist * (0.5 + rng() * 0.8))
            )
            result.push({
                category: "transit" as POICategory,
                name: station.name,
                lat: station.lat,
                lng: station.lng,
                distanceMeters: normalizedDist
            })
        }
    } else {
        // Fallback: generate generic transit stops
        for (let i = 0; i < 3; i++) {
            const angle = rng() * 2 * Math.PI
            const offsetDist = 200 + rng() * 600
            const dLat = (offsetDist / 111320) * Math.cos(angle)
            const dLng =
                (offsetDist / (111320 * Math.cos((lat * Math.PI) / 180))) *
                Math.sin(angle)
            result.push({
                category: "transit" as POICategory,
                name: `Station ${i + 1}`,
                lat: lat + dLat,
                lng: lng + dLng,
                distanceMeters: Math.round(offsetDist)
            })
        }
    }

    // ── Non-transit categories ──
    const categories: Array<{
        category: POICategory
        names: string[]
        countPerTier: [number, number, number] // 400m, 800m, 1600m
    }> = [
        { category: "dining", names: DINING_NAMES, countPerTier: [1, 2, 3] },
        {
            category: "shopping",
            names: SHOPPING_NAMES,
            countPerTier: [1, 1, 2]
        },
        { category: "parks", names: PARKS_NAMES, countPerTier: [1, 1, 2] },
        {
            category: "healthcare",
            names: HEALTHCARE_NAMES,
            countPerTier: [1, 1, 2]
        }
    ]

    for (const cat of categories) {
        const picked = shuffleAndPick(cat.names, cat.countPerTier[2], rng)
        for (let i = 0; i < picked.length; i++) {
            // Assign distance based on which tier this POI "belongs" to
            let tier: number
            if (i < cat.countPerTier[0]) {
                tier = 0 // 400m tier
            } else if (i < cat.countPerTier[0] + cat.countPerTier[1]) {
                tier = 1 // 800m tier
            } else {
                tier = 2 // 1600m tier
            }

            const minDist = [100, 450, 850][tier]
            const maxDist = [380, 780, 1550][tier]
            const dist = Math.round(minDist + rng() * (maxDist - minDist))

            // Place at approximate position in the direction of the rng angle
            const angle = rng() * 2 * Math.PI
            const dLat = (dist / 111320) * Math.cos(angle)
            const dLng =
                (dist / (111320 * Math.cos((lat * Math.PI) / 180))) *
                Math.sin(angle)

            result.push({
                category: cat.category,
                name: picked[i],
                lat: lat + dLat,
                lng: lng + dLng,
                distanceMeters: dist
            })
        }
    }

    return result
}
