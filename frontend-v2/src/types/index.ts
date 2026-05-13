// =============================================================================
// TypeScript types mirroring Go backend models (backend/internal/models/models.go)
// =============================================================================

// --- Enums ---

export type WorkflowStatus =
    | "new"
    | "maybe"
    | "toured"
    | "shortlist"
    | "rejected"
    | "deleted"

export type MustHaveState = "matches" | "unresolved" | "fails"

export type Confidence = "high" | "medium" | "low"

export type RefreshDomain =
    | "vendor"
    | "geocode"
    | "commute"
    | "subway"
    | "poi"
    | "map_data"

export type Importance = "must_have" | "nice_to_have" | "dont_care"

export type FeatureValue = "yes" | "no" | "unknown"

export type LaundryValue = "in_unit" | "in_building" | "none" | "unknown"

// --- UI Filter Types ---

/** Bedroom filter for sidebar dropdown. Values unchanged from legacy for localStorage compat. */
export type BedroomFilter = "all" | "studio" | "1br" | "2br"

/** Sort dimension for the comparison board. */
export type SortFilter =
    | "final-score"
    | "search-score"
    | "price-low"
    | "price-high"

/** Minimal input type for apartment create/edit forms. */
export type ApartmentInput = Omit<ApartmentCreateRequest, never> & {
    id?: number
}

// --- Apartment ---

export interface Apartment {
    id: number
    addressInput: string
    addressNormalized: string
    listingUrl: string
    sourceName: string
    sourceListingId: string
    rent: number
    bedrooms: number
    bathrooms: number
    squareFeet: number
    elevator: FeatureValue
    laundry: LaundryValue
    doorman: FeatureValue
    liveInSuper: FeatureValue
    dishwasher: FeatureValue
    latitude: number
    longitude: number
    googlePlaceId?: string

    vendorPayloadJSON: string
    geocodePayloadJSON: string
    commutePayloadJSON: string
    routePolylineJSON: string
    subwayPayloadJSON: string // Deprecated combined field kept for transition
    poiPayloadJSON: string // Deprecated combined field kept for transition
    subwayScoringPayloadJSON: string
    poiScoringPayloadJSON: string
    poiDisplayPayloadJSON: string

    vendorSuggestion?: VendorResult

    workflowStatus: WorkflowStatus
    positiveTags: string[]
    warningTags: string[]
    shortNote: string
    detailedNote: string

    layoutSpaceRating: number
    buildingCommonRating: number
    streetNoiseRating: number
    valueAfterSeeingRating: number

    mustHaveState: MustHaveState
    confidence: Confidence
    searchFitScore: number
    locationFit: number
    apartmentSpecFit: number
    reviewAdjustment?: number
    finalDecisionScore?: number

    vendorRefreshedAt?: string // ISO 8601 time (Go *time.Time → JSON string)
    geocodedAt?: string
    commuteRefreshedAt?: string
    subwayRefreshedAt?: string
    poiScoringRefreshedAt?: string
    poiDisplayRefreshedAt?: string
    poiRefreshedAt?: string
    reviewedAt?: string
    refreshStatus?: "idle" | "pending" | "completed" | "failed"

    computed: ComputedBreakdown
}

export interface ComputedBreakdown {
    commutePoints: number
    subwayPoints: number
    essentialsPoints: number
    commuteMinutes: number
    nearestSubwayMinutes: number
    withinTenMinSubway: boolean
    nearbyLinesCount: number
    nearestGroceryMinutes: number
    nearestPharmacyMinutes: number
    essentialsNearbyCount: number

    displayContextStale: boolean

    budgetPoints: number
    bedroomPoints: number
    bathroomPoints: number
    squareFootagePoints: number
    elevatorPoints: number
    laundryPoints: number
    dishwasherPoints: number
    doormanPoints: number
    liveInSuperPoints: number

    poiContext: POIContext
}

export interface POIContext {
    radiusMiles: number
    counts: Record<string, number>
    nearestMinutes: Record<string, number>
}

// --- VendorResult ---

export interface VendorResult {
    provider: string
    sourceListingId: string
    sourceName: string
    rent: number
    bedrooms: number
    bathrooms: number
    squareFeet: number
    elevator: FeatureValue
    laundry: LaundryValue
    doorman: FeatureValue
    liveInSuper: FeatureValue
    dishwasher: FeatureValue
    unitNumber: string
    description: string
    listingStatus: string
    confidence: Confidence
    rentRangeLow: number
    rentRangeHigh: number
    yearBuilt: number
    lastSalePrice: number
    featuresJson: string
}

// --- Commute / Subway Results ---

export interface CommuteResult {
    provider: string
    minutes: number
    summary: string
}

export interface RoutedCandidate {
    name: string
    identifier: string
    latitude: number
    longitude: number
    distanceRank: number
    routeMinutes: number
    lines?: string[]
}

export interface SubwayResult {
    provider: string
    nearestMinutes: number
    nearbyLines: number
    summary: string
}

export interface SubwayScoringResult {
    provider: string
    candidates: RoutedCandidate[]
    nearestMinutes: number
    nearbyLines: number
    summary: string
}

// --- POI Results ---

export interface POILookupResult {
    provider: string
    radiusMiles: number
    counts: Record<string, number>
    nearestMinutes: Record<string, number>
}

export interface POIScoringResult {
    provider: string
    candidateRadiusMiles: number
    redundancyRadiusMiles: number
    groceryCandidates: RoutedCandidate[]
    pharmacyCandidates: RoutedCandidate[]
    nearestMinutes: Record<string, number>
    essentialsNearbyCount: number
}

export interface POIDisplayResult {
    provider: string
    radiusMiles: number
    counts: Record<string, number>
    nearestMinutes: Record<string, number>
}

// --- Map Data ---

export interface POIPoint {
    id: number
    apartmentId: number
    name: string
    type: string
    latitude: number
    longitude: number
    distanceM: number
    osmID: number
    osmType: string
    googlePlaceId?: string
}

export interface RoutePolyline {
    encoded: string
    precision: number
    duration: number
    distance: number
    stepsCount: number
}

export interface MapDataApartment {
    id: number
    addressInput: string
    latitude: number
    longitude: number
    googlePlaceId?: string
    finalDecisionScore?: number
    commuteMinutes?: number
    POIDisplayRefreshedAt?: string
    CommuteRefreshedAt?: string
    GeocodedAt?: string
    poiPoints: POIPoint[]
    routePolyline?: RoutePolyline
}

export interface MapDataResponse {
    data: MapDataApartment[]
    requestedApartmentIds: number[]
    missingApartmentIds: number[]
}

// --- Scoring ---

export interface Scoring {
    budgetMin: number
    budgetMax: number
    squareFeetMin: number
    squareFeetIdeal: number
    bedroomsMin: number
    bedroomsMax: number
    bathroomsMin: number
    bathroomsMax: number

    elevatorImportance: Importance
    laundryImportance: Importance
    laundryInUnitPreferred: boolean
    doormanImportance: Importance
    liveInSuperImportance: Importance
    dishwasherImportance: Importance

    poiRadiusMiles: number
    commuteDestination: string
    commuteArriveByHour: number
    commuteArriveByMinute: number
}

// --- Requests / Responses ---

export interface ApartmentCreateRequest {
    addressInput: string
    listingUrl: string
    rent?: number
    bedrooms?: number
    bathrooms?: number
    squareFeet?: number
    elevator?: FeatureValue
    laundry?: LaundryValue
    doorman?: FeatureValue
    liveInSuper?: FeatureValue
    dishwasher?: FeatureValue
    workflowStatus?: WorkflowStatus
    positiveTags?: string[]
    warningTags?: string[]
    shortNote?: string
    detailedNote?: string
}

export interface ApartmentUpdateRequest {
    addressInput?: string
    listingUrl?: string
    rent?: number
    bedrooms?: number
    bathrooms?: number
    squareFeet?: number
    elevator?: FeatureValue
    laundry?: LaundryValue
    doorman?: FeatureValue
    liveInSuper?: FeatureValue
    dishwasher?: FeatureValue
    workflowStatus?: WorkflowStatus
    positiveTags?: string[]
    warningTags?: string[]
    shortNote?: string
    detailedNote?: string
    sourceName?: string
    sourceListingId?: string
}

export interface ReviewUpdateRequest {
    layoutSpaceRating: number
    buildingCommonRating: number
    streetNoiseRating: number
    valueAfterSeeingRating: number
    workflowStatus: WorkflowStatus
    positiveTags: string[]
    warningTags: string[]
    shortNote: string
    detailedNote: string
}

export interface RefreshRequest {
    domains: RefreshDomain[]
}

export interface BatchRefreshRequest {
    apartmentIds: number[]
    domains: RefreshDomain[]
}

export interface RefreshResultItem {
    id: number
    success: boolean
    apartment?: Apartment
    error?: string
}

export interface BatchRefreshResponse {
    results: RefreshResultItem[]
}
