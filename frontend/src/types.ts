export type WorkflowStatus =
    | "new"
    | "maybe"
    | "toured"
    | "shortlist"
    | "rejected"

export type MustHaveState = "matches" | "unresolved" | "fails"

export type Confidence = "high" | "medium" | "low"

export type RefreshDomain =
    | "vendor"
    | "geocode"
    | "commute"
    | "subway"
    | "poi"
    | "map_data"

export type FeatureValue = "yes" | "no" | "unknown"

export type LaundryValue = "in_unit" | "in_building" | "none" | "unknown"

export type Importance = "must_have" | "nice_to_have" | "dont_care"

export type WorkflowFilter = "all" | "shortlist" | "toured"

export interface POIContext {
    radiusMiles: number
    counts: Record<string, number>
    nearestMinutes: Record<string, number>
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
    poiContext: POIContext
}

export interface Apartment {
    id: number
    addressInput: string
    addressNormalized: string
    listingUrl: string
    sourceName: string
    sourceListingId: string
    rent: number | null
    bedrooms: number | null
    bathrooms: number | null
    squareFeet: number | null
    elevator: FeatureValue
    laundry: LaundryValue
    doorman: FeatureValue
    liveInSuper: FeatureValue
    dishwasher: FeatureValue
    latitude: number | null
    longitude: number | null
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
    searchFitScore: number | null
    locationFit: number | null
    apartmentSpecFit: number | null
    reviewAdjustment: number | null
    finalDecisionScore: number | null
    vendorRefreshedAt: string | null
    geocodedAt: string | null
    commuteRefreshedAt: string | null
    subwayRefreshedAt: string | null
    poiScoringRefreshedAt: string | null
    poiDisplayRefreshedAt: string | null
    poiRefreshedAt: string | null
    reviewedAt: string | null
    vendorSuggestion?: VendorSuggestion | null
    computed: ComputedBreakdown
}

export interface VendorSuggestion {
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
}

export interface Preferences {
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

export interface FiltersState {
    showRejected: boolean
    hideMustHaveFailures: boolean
    workflowFilter: WorkflowFilter
}

export interface RefreshResultSuccess {
    id: number
    success: true
    apartment: Apartment
    error?: string
}

export interface RefreshResultFailure {
    id: number
    success: false
    error: string
    apartment?: never
}

export type RefreshResultItem = RefreshResultSuccess | RefreshResultFailure

export interface BatchRefreshResponse {
    results: RefreshResultItem[]
}

export type DrawerMode = "add" | "edit" | "review"

export type DrawerOrigin = "board" | "map"

export type DrawerSourceState = "api" | "cache" | "demo"

export interface DrawerProvenance {
    origin: DrawerOrigin
    sourceState: DrawerSourceState
}

export interface ApartmentDraft extends Apartment {}

export type MapDetailMode = "territory" | "neighborhood" | "street"

export type MapPoiCategory =
    | "grocery"
    | "pharmacy"
    | "coffee"
    | "restaurant"
    | "gym"
    | "park"
    | "bar"
    | "subway"

export interface MapPoiPoint {
    id: number
    apartmentId: number
    name: string
    type: MapPoiCategory
    latitude: number
    longitude: number
    distanceM: number
    osmID: number
}

export interface MapRoutePolyline {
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
    finalDecisionScore: number
    commuteMinutes: number
    POIDisplayRefreshedAt: string | null
    CommuteRefreshedAt: string | null
    GeocodedAt: string | null
    poiPoints: MapPoiPoint[]
    routePolyline: MapRoutePolyline | null
}
