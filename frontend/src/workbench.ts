import type {
    Apartment,
    Confidence,
    FiltersState,
    MustHaveState,
    RefreshDomain,
    WorkflowFilter,
    WorkflowStatus
} from "./types"

export const workflowLabels: Record<WorkflowStatus, string> = {
    new: "New",
    maybe: "Maybe",
    toured: "Toured",
    shortlist: "Shortlist",
    rejected: "Rejected"
}

export const mustHaveLabels: Record<MustHaveState, string> = {
    matches: "Matches must-haves",
    unresolved: "Has unresolved must-haves",
    fails: "Fails must-have"
}

export const confidenceLabels: Record<Confidence, string> = {
    high: "High confidence",
    medium: "Medium confidence",
    low: "Low confidence"
}

export function formatListingSource(
    sourceName: string,
    sourceListingId: string
): string {
    if (!sourceName) {
        return "Manual entry"
    }

    return sourceListingId ? `${sourceName} · ${sourceListingId}` : sourceName
}

export const refreshDomainLabels: Record<RefreshDomain, string> = {
    vendor: "Vendor",
    geocode: "Geocode",
    commute: "Commute",
    subway: "Subway",
    poi: "POI",
    map_data: "Map data"
}

export type SortDimension = "score" | "price" | "commute" | "subway" | "status"

export const sortLabels: Record<SortDimension, string> = {
    score: "Score (best available)",
    price: "Price (lowest first)",
    commute: "Commute (shortest first)",
    subway: "Subway access (nearest first)",
    status: "Workflow status"
}

export const workflowFilterLabels: Record<WorkflowFilter, string> = {
    all: "All apartments",
    shortlist: "Shortlisted only",
    toured: "Toured only"
}

const reviewWeights = {
    layoutSpaceRating: 7,
    buildingCommonRating: 5,
    streetNoiseRating: 5,
    valueAfterSeeingRating: 3
} as const

const ratingFactor: Record<number, number> = {
    1: -1,
    2: -0.5,
    3: 0,
    4: 0.5,
    5: 1
}

export function getBestAvailableScore(apartment: Apartment): number {
    return apartment.finalDecisionScore ?? apartment.searchFitScore ?? -1
}

export function getBestAvailableLabel(apartment: Apartment): string {
    return apartment.finalDecisionScore != null
        ? "Final Decision Score"
        : "Search Fit Score"
}

export function compareApartments(left: Apartment, right: Apartment): number {
    const scoreDelta =
        getBestAvailableScore(right) - getBestAvailableScore(left)
    if (scoreDelta !== 0) {
        return scoreDelta
    }

    const leftRent = left.rent ?? Number.POSITIVE_INFINITY
    const rightRent = right.rent ?? Number.POSITIVE_INFINITY
    if (leftRent !== rightRent) {
        return leftRent - rightRent
    }

    const leftCommute = left.computed.commuteMinutes || Number.POSITIVE_INFINITY
    const rightCommute =
        right.computed.commuteMinutes || Number.POSITIVE_INFINITY
    if (leftCommute !== rightCommute) {
        return leftCommute - rightCommute
    }

    return left.addressNormalized.localeCompare(right.addressNormalized)
}

export function getSortComparator(
    dimension: SortDimension
): (left: Apartment, right: Apartment) => number {
    switch (dimension) {
        case "score":
            return compareApartments
        case "price":
            return (left, right) => {
                const leftRent = left.rent ?? Number.POSITIVE_INFINITY
                const rightRent = right.rent ?? Number.POSITIVE_INFINITY
                if (leftRent !== rightRent) return leftRent - rightRent
                return (
                    getBestAvailableScore(right) - getBestAvailableScore(left)
                )
            }
        case "commute":
            return (left, right) => {
                const leftCommute =
                    left.computed.commuteMinutes || Number.POSITIVE_INFINITY
                const rightCommute =
                    right.computed.commuteMinutes || Number.POSITIVE_INFINITY
                if (leftCommute !== rightCommute)
                    return leftCommute - rightCommute
                return (
                    getBestAvailableScore(right) - getBestAvailableScore(left)
                )
            }
        case "subway":
            return (left, right) => {
                const leftSubway =
                    left.computed.nearestSubwayMinutes ||
                    Number.POSITIVE_INFINITY
                const rightSubway =
                    right.computed.nearestSubwayMinutes ||
                    Number.POSITIVE_INFINITY
                if (leftSubway !== rightSubway) return leftSubway - rightSubway
                return (
                    getBestAvailableScore(right) - getBestAvailableScore(left)
                )
            }
        case "status": {
            const statusOrder: Record<WorkflowStatus, number> = {
                new: 0,
                maybe: 1,
                toured: 2,
                shortlist: 3,
                rejected: 4
            }
            return (left, right) => {
                const leftOrder = statusOrder[left.workflowStatus]
                const rightOrder = statusOrder[right.workflowStatus]
                if (leftOrder !== rightOrder) return leftOrder - rightOrder
                return (
                    getBestAvailableScore(right) - getBestAvailableScore(left)
                )
            }
        }
        default:
            return compareApartments
    }
}

export function filterApartments(
    apartments: Apartment[],
    filters: FiltersState
): Apartment[] {
    return apartments.filter(apartment => {
        if (!filters.showRejected && apartment.workflowStatus === "rejected") {
            return false
        }

        if (
            filters.hideMustHaveFailures &&
            apartment.mustHaveState === "fails"
        ) {
            return false
        }

        if (filters.workflowFilter !== "all") {
            if (filters.workflowFilter === "shortlist") {
                return apartment.workflowStatus === "shortlist"
            }
            if (filters.workflowFilter === "toured") {
                return apartment.workflowStatus === "toured"
            }
        }

        return true
    })
}

export function formatCurrency(value: number | null): string {
    if (value == null) {
        return "Unknown"
    }

    return new Intl.NumberFormat("en-US", {
        style: "currency",
        currency: "USD",
        maximumFractionDigits: 0
    }).format(value)
}

export function formatCount(value: number | null, suffix: string): string {
    if (value == null) {
        return "Unknown"
    }

    const whole = Number.isInteger(value) ? `${value}` : value.toFixed(1)
    return `${whole} ${suffix}`
}

export function formatBedsBaths(apartment: Apartment): string {
    return `${formatCount(apartment.bedrooms, "bd")} / ${formatCount(apartment.bathrooms, "ba")}`
}

export function formatScore(value: number | null, max = 100): string {
    if (value == null) {
        return "Not available"
    }

    return `${value} / ${max}`
}

export function formatMinutes(value: number | null): string {
    if (value == null || value <= 0) {
        return "Unknown"
    }

    return `${value} min`
}

export function formatFeatureValue(
    value:
        | Apartment["elevator"]
        | Apartment["doorman"]
        | Apartment["liveInSuper"]
        | Apartment["dishwasher"]
): string {
    if (value === "yes") {
        return "Yes"
    }

    if (value === "no") {
        return "No"
    }

    return "Unknown"
}

export function formatLaundryValue(value: Apartment["laundry"]): string {
    switch (value) {
        case "in_unit":
            return "In-unit"
        case "in_building":
            return "In-building"
        case "none":
            return "None"
        default:
            return "Unknown"
    }
}

export function formatTimestamp(value: string | null): string {
    if (!value) {
        return "Never"
    }

    return new Intl.DateTimeFormat("en-US", {
        month: "short",
        day: "numeric",
        hour: "numeric",
        minute: "2-digit"
    }).format(new Date(value))
}

export function splitTagString(value: string): string[] {
    return value
        .split(",")
        .map(item => item.trim())
        .filter(Boolean)
}

export function joinTagString(values: string[]): string {
    return values.join(", ")
}

export function computeReviewAdjustment(apartment: Apartment): number | null {
    const ratings = [
        apartment.layoutSpaceRating,
        apartment.buildingCommonRating,
        apartment.streetNoiseRating,
        apartment.valueAfterSeeingRating
    ]

    if (ratings.every(rating => rating === 0)) {
        return null
    }

    const total =
        (ratingFactor[apartment.layoutSpaceRating] ?? 0) *
            reviewWeights.layoutSpaceRating +
        (ratingFactor[apartment.buildingCommonRating] ?? 0) *
            reviewWeights.buildingCommonRating +
        (ratingFactor[apartment.streetNoiseRating] ?? 0) *
            reviewWeights.streetNoiseRating +
        (ratingFactor[apartment.valueAfterSeeingRating] ?? 0) *
            reviewWeights.valueAfterSeeingRating

    const clamped = Math.max(-20, Math.min(20, total))
    return Math.round(clamped)
}

export function computeFinalDecisionScore(apartment: Apartment): number | null {
    if (apartment.searchFitScore == null) {
        return null
    }

    const adjustment = computeReviewAdjustment(apartment)
    if (adjustment == null) {
        return null
    }

    return Math.max(0, Math.min(100, apartment.searchFitScore + adjustment))
}

export function formatTime(hour: number, minute: number): string {
    const period = hour >= 12 ? "PM" : "AM"
    const displayHour = hour % 12 === 0 ? 12 : hour % 12
    return `${displayHour}:${String(minute).padStart(2, "0")} ${period}`
}

export function formatPricePerSqft(
    rent: number | null,
    squareFeet: number | null
): string {
    if (rent == null || squareFeet == null || squareFeet <= 0) {
        return "N/A"
    }
    return `$${Math.round(rent / squareFeet)}/sqft`
}
