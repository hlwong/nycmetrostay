import type { Apartment, ApartmentDraft } from "./types"
import { computeFinalDecisionScore, computeReviewAdjustment } from "./workbench"

export function createBlankApartment(nextId: number): ApartmentDraft {
    return {
        id: nextId,
        addressInput: "",
        addressNormalized: "",
        listingUrl: "",
        sourceName: "",
        sourceListingId: "",
        rent: 0,
        bedrooms: 0,
        bathrooms: 0,
        squareFeet: 0,
        elevator: "unknown",
        laundry: "unknown",
        doorman: "unknown",
        liveInSuper: "unknown",
        dishwasher: "unknown",
        latitude: null,
        longitude: null,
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
        confidence: "low",
        searchFitScore: null,
        locationFit: null,
        apartmentSpecFit: null,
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
            commutePoints: 0,
            subwayPoints: 0,
            essentialsPoints: 0,
            commuteMinutes: 0,
            nearestSubwayMinutes: 0,
            withinTenMinSubway: false,
            nearbyLinesCount: 0,
            nearestGroceryMinutes: 0,
            nearestPharmacyMinutes: 0,
            essentialsNearbyCount: 0,
            poiContext: {
                radiusMiles: 1,
                counts: {},
                nearestMinutes: {}
            },
            displayContextStale: false
        }
    }
}

export function normalizeApartment(apartment: ApartmentDraft): Apartment {
    const reviewAdjustment = computeReviewAdjustment(apartment)
    const finalDecisionScore = computeFinalDecisionScore(apartment)
    const reviewedAt =
        reviewAdjustment == null
            ? null
            : (apartment.reviewedAt ?? new Date().toISOString())

    return {
        ...apartment,
        addressNormalized:
            apartment.addressNormalized || apartment.addressInput,
        positiveTags: apartment.positiveTags,
        warningTags: apartment.warningTags,
        reviewAdjustment,
        finalDecisionScore,
        reviewedAt
    }
}

export function applyVendorSuggestion(
    apartment: ApartmentDraft
): ApartmentDraft {
    const suggestion = apartment.vendorSuggestion
    if (!suggestion) {
        return apartment
    }

    return {
        ...apartment,
        sourceName: apartment.sourceName || suggestion.sourceName,
        sourceListingId:
            apartment.sourceListingId || suggestion.sourceListingId,
        rent: apartment.rent ?? (suggestion.rent || null),
        bedrooms: apartment.bedrooms ?? (suggestion.bedrooms || null),
        bathrooms: apartment.bathrooms ?? (suggestion.bathrooms || null),
        squareFeet: apartment.squareFeet ?? (suggestion.squareFeet || null),
        elevator:
            apartment.elevator === "unknown"
                ? suggestion.elevator
                : apartment.elevator,
        laundry:
            apartment.laundry === "unknown"
                ? suggestion.laundry
                : apartment.laundry,
        doorman:
            apartment.doorman === "unknown"
                ? suggestion.doorman
                : apartment.doorman,
        liveInSuper:
            apartment.liveInSuper === "unknown"
                ? suggestion.liveInSuper
                : apartment.liveInSuper,
        dishwasher:
            apartment.dishwasher === "unknown"
                ? suggestion.dishwasher
                : apartment.dishwasher
    }
}
