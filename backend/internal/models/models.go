package models

import "time"

type WorkflowStatus string

const (
	WorkflowNew       WorkflowStatus = "new"
	WorkflowMaybe     WorkflowStatus = "maybe"
	WorkflowToured    WorkflowStatus = "toured"
	WorkflowShortlist WorkflowStatus = "shortlist"
	WorkflowRejected  WorkflowStatus = "rejected"
	WorkflowDeleted   WorkflowStatus = "deleted"
)

type MustHaveState string

const (
	MustHaveMatches    MustHaveState = "matches"
	MustHaveUnresolved MustHaveState = "unresolved"
	MustHaveFails      MustHaveState = "fails"
)

type Confidence string

const (
	ConfidenceHigh   Confidence = "high"
	ConfidenceMedium Confidence = "medium"
	ConfidenceLow    Confidence = "low"
)

type RefreshDomain string

const (
	RefreshVendor  RefreshDomain = "vendor"
	RefreshGeocode RefreshDomain = "geocode"
	RefreshCommute RefreshDomain = "commute"
	RefreshSubway  RefreshDomain = "subway"
	RefreshPOI     RefreshDomain = "poi"
	RefreshMapData RefreshDomain = "map_data"
)

type RefreshStatus string

const (
	RefreshIdle      RefreshStatus = "idle"
	RefreshPending   RefreshStatus = "pending"
	RefreshCompleted RefreshStatus = "completed"
	RefreshFailed    RefreshStatus = "failed"
)

type Importance string

const (
	ImportanceMustHave   Importance = "must_have"
	ImportanceNiceToHave Importance = "nice_to_have"
	ImportanceDontCare   Importance = "dont_care"
)

type FeatureValue string

const (
	FeatureYes     FeatureValue = "yes"
	FeatureNo      FeatureValue = "no"
	FeatureUnknown FeatureValue = "unknown"
)

type LaundryValue string

const (
	LaundryInUnit     LaundryValue = "in_unit"
	LaundryInBuilding LaundryValue = "in_building"
	LaundryNone       LaundryValue = "none"
	LaundryUnknown    LaundryValue = "unknown"
)

type Apartment struct {
	ID                int64        `json:"id"`
	AddressInput      string       `json:"addressInput"`
	AddressNormalized string       `json:"addressNormalized"`
	ListingURL        string       `json:"listingUrl"`
	SourceName        string       `json:"sourceName"`
	SourceListingID   string       `json:"sourceListingId"`
	Rent              float64      `json:"rent"`
	Bedrooms          float64      `json:"bedrooms"`
	Bathrooms         float64      `json:"bathrooms"`
	SquareFeet        float64      `json:"squareFeet"`
	Elevator          FeatureValue `json:"elevator"`
	Laundry           LaundryValue `json:"laundry"`
	Doorman           FeatureValue `json:"doorman"`
	LiveInSuper       FeatureValue `json:"liveInSuper"`
	Dishwasher        FeatureValue `json:"dishwasher"`
	Latitude          float64      `json:"latitude"`
	Longitude         float64      `json:"longitude"`
	GooglePlaceID     string       `json:"googlePlaceId,omitempty"`

	VendorPayloadJSON        string        `json:"-"`
	GeocodePayloadJSON       string        `json:"-"`
	CommutePayloadJSON       string        `json:"-"`
	RoutePolylineJSON        string        `json:"-"`
	SubwayPayloadJSON        string        `json:"-"` // Deprecated combined field kept for transition.
	POIPayloadJSON           string        `json:"-"` // Deprecated combined field kept for transition.
	SubwayScoringPayloadJSON string        `json:"-"`
	POIScoringPayloadJSON    string        `json:"-"`
	POIDisplayPayloadJSON    string        `json:"-"`
	VendorSuggestion         *VendorResult `json:"vendorSuggestion,omitempty"`

	WorkflowStatus WorkflowStatus `json:"workflowStatus"`
	PositiveTags   []string       `json:"positiveTags"`
	WarningTags    []string       `json:"warningTags"`
	ShortNote      string         `json:"shortNote"`
	DetailedNote   string         `json:"detailedNote"`

	LayoutSpaceRating      int `json:"layoutSpaceRating"`
	BuildingCommonRating   int `json:"buildingCommonRating"`
	StreetNoiseRating      int `json:"streetNoiseRating"`
	ValueAfterSeeingRating int `json:"valueAfterSeeingRating"`

	MustHaveState      MustHaveState `json:"mustHaveState"`
	Confidence         Confidence    `json:"confidence"`
	SearchFitScore     int           `json:"searchFitScore"`
	LocationFit        int           `json:"locationFit"`
	ApartmentSpecFit   int           `json:"apartmentSpecFit"`
	ReviewAdjustment   *int          `json:"reviewAdjustment"`
	FinalDecisionScore *int          `json:"finalDecisionScore"`

	VendorRefreshedAt     *time.Time    `json:"vendorRefreshedAt"`
	GeocodedAt            *time.Time    `json:"geocodedAt"`
	CommuteRefreshedAt    *time.Time    `json:"commuteRefreshedAt"`
	SubwayRefreshedAt     *time.Time    `json:"subwayRefreshedAt"`
	POIScoringRefreshedAt *time.Time    `json:"poiScoringRefreshedAt"`
	POIDisplayRefreshedAt *time.Time    `json:"poiDisplayRefreshedAt"`
	POIRefreshedAt        *time.Time    `json:"poiRefreshedAt"`
	ReviewedAt            *time.Time    `json:"reviewedAt"`
	RefreshStatus         RefreshStatus `json:"refreshStatus"`

	Computed ComputedBreakdown `json:"computed"`
}

type ComputedBreakdown struct {
	CommutePoints          int  `json:"commutePoints"`
	SubwayPoints           int  `json:"subwayPoints"`
	EssentialsPoints       int  `json:"essentialsPoints"`
	CommuteMinutes         int  `json:"commuteMinutes"`
	NearestSubwayMinutes   int  `json:"nearestSubwayMinutes"`
	WithinTenMinSubway     bool `json:"withinTenMinSubway"`
	NearbyLinesCount       int  `json:"nearbyLinesCount"`
	NearestGroceryMinutes  int  `json:"nearestGroceryMinutes"`
	NearestPharmacyMinutes int  `json:"nearestPharmacyMinutes"`
	EssentialsNearbyCount  int  `json:"essentialsNearbyCount"`

	DisplayContextStale bool `json:"displayContextStale"`

	BudgetPoints        float64 `json:"budgetPoints"`
	BedroomPoints       float64 `json:"bedroomPoints"`
	BathroomPoints      float64 `json:"bathroomPoints"`
	SquareFootagePoints float64 `json:"squareFootagePoints"`
	ElevatorPoints      float64 `json:"elevatorPoints"`
	LaundryPoints       float64 `json:"laundryPoints"`
	DishwasherPoints    float64 `json:"dishwasherPoints"`
	DoormanPoints       float64 `json:"doormanPoints"`
	LiveInSuperPoints   float64 `json:"liveInSuperPoints"`

	POIContext POIContext `json:"poiContext"`
}

type GeocodeResult struct {
	Provider          string  `json:"provider"`
	NormalizedAddress string  `json:"normalizedAddress"`
	Latitude          float64 `json:"latitude"`
	Longitude         float64 `json:"longitude"`
	GooglePlaceID     string  `json:"googlePlaceId,omitempty"`
	FormattedAddress  string  `json:"formattedAddress,omitempty"`
}

type VendorResult struct {
	Provider        string       `json:"provider"`
	SourceListingID string       `json:"sourceListingId"`
	SourceName      string       `json:"sourceName"`
	Rent            float64      `json:"rent"`
	Bedrooms        float64      `json:"bedrooms"`
	Bathrooms       float64      `json:"bathrooms"`
	SquareFeet      float64      `json:"squareFeet"`
	Elevator        FeatureValue `json:"elevator"`
	Laundry         LaundryValue `json:"laundry"`
	Doorman         FeatureValue `json:"doorman"`
	LiveInSuper     FeatureValue `json:"liveInSuper"`
	Dishwasher      FeatureValue `json:"dishwasher"`
	UnitNumber      string       `json:"unitNumber"`
	Description     string       `json:"description"`
	ListingStatus   string       `json:"listingStatus"`
	Confidence      Confidence   `json:"confidence"`
	RentRangeLow    float64      `json:"rentRangeLow"`
	RentRangeHigh   float64      `json:"rentRangeHigh"`
	YearBuilt       float64      `json:"yearBuilt"`
	LastSalePrice   float64      `json:"lastSalePrice"`
	FeaturesJSON    string       `json:"featuresJson"`
}

type CommuteResult struct {
	Provider string `json:"provider"`
	Minutes  int    `json:"minutes"`
	Summary  string `json:"summary"`
}

type SubwayResult struct {
	Provider       string `json:"provider"`
	NearestMinutes int    `json:"nearestMinutes"`
	NearbyLines    int    `json:"nearbyLines"`
	Summary        string `json:"summary"`
}

type RoutedCandidate struct {
	Name         string   `json:"name"`
	Identifier   string   `json:"identifier"`
	Latitude     float64  `json:"latitude"`
	Longitude    float64  `json:"longitude"`
	DistanceRank float64  `json:"distanceRank"`
	RouteMinutes int      `json:"routeMinutes"`
	Lines        []string `json:"lines,omitempty"`
}

type SubwayScoringResult struct {
	Provider       string            `json:"provider"`
	Candidates     []RoutedCandidate `json:"candidates"`
	NearestMinutes int               `json:"nearestMinutes"`
	NearbyLines    int               `json:"nearbyLines"`
	Summary        string            `json:"summary"`
}

type POILookupResult struct {
	Provider       string         `json:"provider"`
	RadiusMiles    float64        `json:"radiusMiles"`
	Counts         map[string]int `json:"counts"`
	NearestMinutes map[string]int `json:"nearestMinutes"`
}

type POIScoringResult struct {
	Provider              string            `json:"provider"`
	CandidateRadiusMiles  float64           `json:"candidateRadiusMiles"`
	RedundancyRadiusMiles float64           `json:"redundancyRadiusMiles"`
	GroceryCandidates     []RoutedCandidate `json:"groceryCandidates"`
	PharmacyCandidates    []RoutedCandidate `json:"pharmacyCandidates"`
	NearestMinutes        map[string]int    `json:"nearestMinutes"`
	EssentialsNearbyCount int               `json:"essentialsNearbyCount"`
}

type POIDisplayResult struct {
	Provider       string         `json:"provider"`
	RadiusMiles    float64        `json:"radiusMiles"`
	Counts         map[string]int `json:"counts"`
	NearestMinutes map[string]int `json:"nearestMinutes"`
}

type POIContext struct {
	RadiusMiles    float64        `json:"radiusMiles"`
	Counts         map[string]int `json:"counts"`
	NearestMinutes map[string]int `json:"nearestMinutes"`
}

type POIPoint struct {
	ID            int64   `json:"id"`
	ApartmentID   int64   `json:"apartmentId"`
	Name          string  `json:"name"`
	Type          string  `json:"type"`
	Latitude      float64 `json:"latitude"`
	Longitude     float64 `json:"longitude"`
	DistanceM     float64 `json:"distanceM"`
	OSMID         int64   `json:"osmID"`
	OSMType       string  `json:"osmType"`
	GooglePlaceID string  `json:"googlePlaceId,omitempty"`
}

type RoutePolyline struct {
	Encoded    string `json:"encoded"`
	Precision  int    `json:"precision"`
	Duration   int    `json:"duration"`
	Distance   int    `json:"distance"`
	StepsCount int    `json:"stepsCount"`
}

type MapDataApartment struct {
	ID                    int64          `json:"id"`
	AddressInput          string         `json:"addressInput"`
	Latitude              float64        `json:"latitude"`
	Longitude             float64        `json:"longitude"`
	GooglePlaceID         string         `json:"googlePlaceId,omitempty"`
	FinalDecisionScore    int            `json:"finalDecisionScore"`
	CommuteMinutes        int            `json:"commuteMinutes"`
	POIDisplayRefreshedAt *time.Time     `json:"POIDisplayRefreshedAt"`
	CommuteRefreshedAt    *time.Time     `json:"CommuteRefreshedAt"`
	GeocodedAt            *time.Time     `json:"GeocodedAt"`
	POIPoints             []POIPoint     `json:"poiPoints"`
	RoutePolyline         *RoutePolyline `json:"routePolyline"`
}

type MapDataResponse struct {
	Data                  []MapDataApartment `json:"data"`
	RequestedApartmentIDs []int64            `json:"requestedApartmentIds"`
	MissingApartmentIDs   []int64            `json:"missingApartmentIds"`
}

type Scoring struct {
	BudgetMin       float64 `json:"budgetMin"`
	BudgetMax       float64 `json:"budgetMax"`
	SquareFeetMin   float64 `json:"squareFeetMin"`
	SquareFeetIdeal float64 `json:"squareFeetIdeal"`
	BedroomsMin     int     `json:"bedroomsMin"`
	BedroomsMax     int     `json:"bedroomsMax"`
	BathroomsMin    float64 `json:"bathroomsMin"`
	BathroomsMax    float64 `json:"bathroomsMax"`

	ElevatorImportance     Importance `json:"elevatorImportance"`
	LaundryImportance      Importance `json:"laundryImportance"`
	LaundryInUnitPreferred bool       `json:"laundryInUnitPreferred"`
	DoormanImportance      Importance `json:"doormanImportance"`
	LiveInSuperImportance  Importance `json:"liveInSuperImportance"`
	DishwasherImportance   Importance `json:"dishwasherImportance"`

	POIRadiusMiles        float64 `json:"poiRadiusMiles"`
	CommuteDestination    string  `json:"commuteDestination"`
	CommuteArriveByHour   int     `json:"commuteArriveByHour"`
	CommuteArriveByMinute int     `json:"commuteArriveByMinute"`
}

func DefaultScoring() Scoring {
	return Scoring{
		BudgetMin:              2500,
		BudgetMax:              4000,
		SquareFeetMin:          600,
		SquareFeetIdeal:        1000,
		BedroomsMin:            2,
		BedroomsMax:            3,
		BathroomsMin:           1.5,
		BathroomsMax:           2,
		ElevatorImportance:     ImportanceMustHave,
		LaundryImportance:      ImportanceNiceToHave,
		LaundryInUnitPreferred: true,
		DoormanImportance:      ImportanceDontCare,
		LiveInSuperImportance:  ImportanceDontCare,
		DishwasherImportance:   ImportanceNiceToHave,
		POIRadiusMiles:         1,
		CommuteArriveByHour:    9,
		CommuteArriveByMinute:  0,
	}

}

type ApartmentCreateRequest struct {
	AddressInput   string          `json:"addressInput"`
	ListingURL     string          `json:"listingUrl"`
	Rent           *float64        `json:"rent"`
	Bedrooms       *float64        `json:"bedrooms"`
	Bathrooms      *float64        `json:"bathrooms"`
	SquareFeet     *float64        `json:"squareFeet"`
	Elevator       *FeatureValue   `json:"elevator"`
	Laundry        *LaundryValue   `json:"laundry"`
	Doorman        *FeatureValue   `json:"doorman"`
	LiveInSuper    *FeatureValue   `json:"liveInSuper"`
	Dishwasher     *FeatureValue   `json:"dishwasher"`
	WorkflowStatus *WorkflowStatus `json:"workflowStatus"`
	PositiveTags   []string        `json:"positiveTags"`
	WarningTags    []string        `json:"warningTags"`
	ShortNote      string          `json:"shortNote"`
	DetailedNote   string          `json:"detailedNote"`
}

type ApartmentUpdateRequest struct {
	AddressInput    *string         `json:"addressInput"`
	ListingURL      *string         `json:"listingUrl"`
	Rent            *float64        `json:"rent"`
	Bedrooms        *float64        `json:"bedrooms"`
	Bathrooms       *float64        `json:"bathrooms"`
	SquareFeet      *float64        `json:"squareFeet"`
	Elevator        *FeatureValue   `json:"elevator"`
	Laundry         *LaundryValue   `json:"laundry"`
	Doorman         *FeatureValue   `json:"doorman"`
	LiveInSuper     *FeatureValue   `json:"liveInSuper"`
	Dishwasher      *FeatureValue   `json:"dishwasher"`
	WorkflowStatus  *WorkflowStatus `json:"workflowStatus"`
	PositiveTags    *[]string       `json:"positiveTags"`
	WarningTags     *[]string       `json:"warningTags"`
	ShortNote       *string         `json:"shortNote"`
	DetailedNote    *string         `json:"detailedNote"`
	SourceName      *string         `json:"sourceName"`
	SourceListingID *string         `json:"sourceListingId"`
}

type ReviewUpdateRequest struct {
	LayoutSpaceRating      int            `json:"layoutSpaceRating"`
	BuildingCommonRating   int            `json:"buildingCommonRating"`
	StreetNoiseRating      int            `json:"streetNoiseRating"`
	ValueAfterSeeingRating int            `json:"valueAfterSeeingRating"`
	WorkflowStatus         WorkflowStatus `json:"workflowStatus"`
	PositiveTags           []string       `json:"positiveTags"`
	WarningTags            []string       `json:"warningTags"`
	ShortNote              string         `json:"shortNote"`
	DetailedNote           string         `json:"detailedNote"`
}

type RefreshRequest struct {
	Domains []RefreshDomain `json:"domains"`
	Force   bool            `json:"force,omitempty"`
}

type BatchRefreshRequest struct {
	ApartmentIDs []int64         `json:"apartmentIds"`
	Domains      []RefreshDomain `json:"domains"`
}

// RefreshResultItem is a per-item result from batch refresh.
// On success it contains the refreshed apartment. On failure it carries
// the id and an error message.
type RefreshResultItem struct {
	ID        int64      `json:"id"`
	Success   bool       `json:"success"`
	Apartment *Apartment `json:"apartment,omitempty"`
	Error     string     `json:"error,omitempty"`
}

type BatchRefreshResponse struct {
	Results []RefreshResultItem `json:"results"`
}

type APIResponse[T any] struct {
	Data T `json:"data"`
}
