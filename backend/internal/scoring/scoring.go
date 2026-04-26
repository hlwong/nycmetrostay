package scoring

import (
	"encoding/json"
	"math"
	"strconv"
	"strings"

	"nycmetrostay/backend/internal/models"
)

func Apply(apartment *models.Apartment, prefs models.Preferences) {
	vendor := parseVendor(apartment.VendorPayloadJSON)
	commute := parseCommute(apartment.CommutePayloadJSON)
	subway := parseSubwayScoring(scoringPayloadOrLegacy(apartment.SubwayScoringPayloadJSON, apartment.SubwayPayloadJSON))
	poiScoring := parsePOIScoring(scoringPayloadOrLegacy(apartment.POIScoringPayloadJSON, apartment.POIPayloadJSON))
	poiDisplay := parsePOIDisplay(firstNonEmptyJSON(apartment.POIDisplayPayloadJSON, apartment.POIPayloadJSON))

	apartment.Computed = models.ComputedBreakdown{
		CommuteMinutes:         commute.Minutes,
		NearestSubwayMinutes:   subway.NearestMinutes,
		NearbyLinesCount:       subway.NearbyLines,
		NearestGroceryMinutes:  nearestMinutes(poiScoring.NearestMinutes, "grocery"),
		NearestPharmacyMinutes: nearestMinutes(poiScoring.NearestMinutes, "pharmacy"),
		EssentialsNearbyCount:  poiScoring.EssentialsNearbyCount,
		// WithinTenMinSubway is display-only; subway time bands already reward proximity
		// (≤4 min gets max points), so this flag doesn't independently modify scoring.
		WithinTenMinSubway: subway.NearestMinutes > 0 && subway.NearestMinutes <= 10,
		POIContext: models.POIContext{
			RadiusMiles:    poiDisplay.RadiusMiles,
			Counts:         poiDisplay.Counts,
			NearestMinutes: poiDisplay.NearestMinutes,
		},
	}

	displayContextStale := poiDisplay.RadiusMiles > 0 && poiDisplay.RadiusMiles != prefs.POIRadiusMiles
	apartment.Computed.DisplayContextStale = displayContextStale

	apartment.LocationFit, apartment.Computed.CommutePoints, apartment.Computed.SubwayPoints, apartment.Computed.EssentialsPoints = locationFit(apartment.Computed)
	apartment.ApartmentSpecFit = apartmentSpecFit(apartment, prefs)
	adjustment := reviewAdjustment(apartment)
	apartment.ReviewAdjustment = adjustment
	apartment.SearchFitScore = clampInt(apartment.LocationFit+apartment.ApartmentSpecFit, 0, 100)
	if adjustment != nil {
		value := clampInt(apartment.SearchFitScore+*adjustment, 0, 100)
		apartment.FinalDecisionScore = &value
	} else {
		apartment.FinalDecisionScore = nil
	}
	apartment.MustHaveState = mustHaveState(apartment, prefs)
	apartment.Confidence = confidence(apartment, vendor, commute, subway, poiScoring)

	apartment.Computed.BudgetPoints,
		apartment.Computed.BedroomPoints,
		apartment.Computed.BathroomPoints,
		apartment.Computed.SquareFootagePoints,
		apartment.Computed.ElevatorPoints,
		apartment.Computed.LaundryPoints,
		apartment.Computed.DishwasherPoints,
		apartment.Computed.DoormanPoints,
		apartment.Computed.LiveInSuperPoints = apartmentSpecBreakdown(apartment, prefs)
}

func locationFit(c models.ComputedBreakdown) (total, commutePoints, subwayPoints, essentialsPoints int) {
	commutePoints = commuteBand(c.CommuteMinutes)
	subwayPoints = subwayTimeBand(c.NearestSubwayMinutes) + lineBand(c.NearbyLinesCount)
	essentialsPoints = groceryBand(c.NearestGroceryMinutes) + pharmacyBand(c.NearestPharmacyMinutes) + redundancyBand(c.EssentialsNearbyCount)

	// Normalize when inputs are unavailable: exclude missing components from both numerator and denominator.
	const (
		maxCommutePoints    = 20
		maxSubwayTimePoints = 12
		maxLineBonus        = 3
		maxGroceryPoints    = 8
		maxPharmacyPoints   = 4
		maxRedundancy       = 3
	)
	var earned, available float64
	if c.CommuteMinutes > 0 {
		earned += float64(commutePoints)
		available += maxCommutePoints
	}
	if c.NearestSubwayMinutes > 0 {
		earned += float64(subwayPoints)
		available += float64(maxSubwayTimePoints + maxLineBonus)
	}
	nonZeroEssentials := groceryBand(c.NearestGroceryMinutes) + pharmacyBand(c.NearestPharmacyMinutes) + redundancyBand(c.EssentialsNearbyCount)
	if c.NearestGroceryMinutes > 0 || c.NearestPharmacyMinutes > 0 {
		earned += float64(nonZeroEssentials)
		available += float64(maxGroceryPoints + maxPharmacyPoints + maxRedundancy)
	}

	if available == 0 {
		return 0, commutePoints, subwayPoints, essentialsPoints
	}

	total = clampInt(int(math.Round(50*earned/available)), 0, 50)
	return
}

func apartmentSpecFit(apartment *models.Apartment, prefs models.Preferences) int {
	budget, bedrooms, bathrooms, sqft, elevator, laundry, dishwasher, doorman, super := apartmentSpecBreakdown(apartment, prefs)
	weights := []struct {
		active bool
		points float64
		weight float64
	}{
		{true, budget, 12},
		{true, bedrooms, 8},
		{true, bathrooms, 7},
		{true, sqft, 7},
		{prefs.ElevatorImportance != models.ImportanceDontCare, elevator, 8},
		{prefs.LaundryImportance != models.ImportanceDontCare, laundry, 4},
		{prefs.DishwasherImportance != models.ImportanceDontCare, dishwasher, 2},
		{prefs.DoormanImportance != models.ImportanceDontCare, doorman, 1},
		{prefs.LiveInSuperImportance != models.ImportanceDontCare, super, 1},
	}
	var earned, active float64
	for _, item := range weights {
		if !item.active {
			continue
		}
		active += item.weight
		earned += item.points
	}
	if active == 0 {
		return 50
	}
	return clampInt(int(math.Round(50*earned/active)), 0, 50)
}

func apartmentSpecBreakdown(apartment *models.Apartment, prefs models.Preferences) (budget, bedrooms, bathrooms, sqft, elevator, laundry, dishwasher, doorman, super float64) {
	budget = 12 * budgetSatisfaction(apartment.Rent, prefs.BudgetMax)
	bedrooms = 8 * rangeSatisfaction(apartment.Bedrooms, float64(prefs.BedroomsMin), float64(prefs.BedroomsMax), 1, 0.75, 0.2)
	bathrooms = 7 * rangeSatisfaction(apartment.Bathrooms, prefs.BathroomsMin, prefs.BathroomsMax, 0.5, 0.85, 0.4)
	sqft = 7 * squareFootageSatisfaction(apartment.SquareFeet, prefs.SquareFeetMin, prefs.SquareFeetIdeal)
	elevator = 8 * featureSatisfaction(prefs.ElevatorImportance, apartment.Elevator)
	laundry = 4 * laundrySatisfaction(prefs.LaundryImportance, prefs.LaundryInUnitPreferred, apartment.Laundry)
	dishwasher = 2 * featureSatisfaction(prefs.DishwasherImportance, apartment.Dishwasher)
	doorman = 1 * featureSatisfaction(prefs.DoormanImportance, apartment.Doorman)
	super = 1 * featureSatisfaction(prefs.LiveInSuperImportance, apartment.LiveInSuper)
	return
}

func budgetSatisfaction(rent, max float64) float64 {
	if rent <= 0 || max <= 0 {
		return 0.5
	}
	if rent <= max {
		return 1
	}
	over := (rent - max) / max
	switch {
	case over <= 0.05:
		return 0.7
	case over <= 0.10:
		return 0.4
	default:
		return 0
	}
}

func squareFootageSatisfaction(value, min, ideal float64) float64 {
	if value <= 0 || min <= 0 || ideal <= 0 || ideal <= min {
		return 0.5
	}
	if value >= ideal {
		return 1
	}
	if value >= min {
		return 0.6 + 0.4*((value-min)/(ideal-min))
	}
	if value >= min*0.9 {
		return 0.3
	}
	return 0
}

func rangeSatisfaction(value, min, max, oneStep, aboveScore, belowScore float64) float64 {
	if value == 0 {
		return 0.5
	}
	if value >= min && value <= max {
		return 1
	}
	if value > max && value <= max+oneStep {
		return aboveScore
	}
	if value < min && value >= min-oneStep {
		return belowScore
	}
	return 0
}

func featureSatisfaction(importance models.Importance, value models.FeatureValue) float64 {
	switch importance {
	case models.ImportanceDontCare:
		return 0
	case models.ImportanceMustHave:
		switch value {
		case models.FeatureYes:
			return 1
		case models.FeatureUnknown:
			return 0.5
		default:
			return 0
		}
	default:
		switch value {
		case models.FeatureYes:
			return 1
		case models.FeatureUnknown:
			return 0.75
		default:
			return 0.5
		}
	}
}

func laundrySatisfaction(importance models.Importance, inUnitPreferred bool, value models.LaundryValue) float64 {
	if importance == models.ImportanceDontCare {
		return 0
	}
	if !inUnitPreferred {
		switch value {
		case models.LaundryInUnit, models.LaundryInBuilding:
			return featureSatisfaction(importance, models.FeatureYes)
		case models.LaundryUnknown:
			return featureSatisfaction(importance, models.FeatureUnknown)
		default:
			return featureSatisfaction(importance, models.FeatureNo)
		}
	}
	if importance == models.ImportanceMustHave {
		switch value {
		case models.LaundryInUnit:
			return 1
		case models.LaundryInBuilding:
			return 0.8
		case models.LaundryUnknown:
			return 0.5
		default:
			return 0
		}
	}
	switch value {
	case models.LaundryInUnit:
		return 1
	case models.LaundryInBuilding:
		return 0.9
	case models.LaundryUnknown:
		return 0.75
	default:
		return 0.5
	}
}

func reviewAdjustment(apartment *models.Apartment) *int {
	weighted := []struct {
		rating int
		weight float64
	}{
		{apartment.LayoutSpaceRating, 7},
		{apartment.BuildingCommonRating, 5},
		{apartment.StreetNoiseRating, 5},
		{apartment.ValueAfterSeeingRating, 3},
	}
	var total float64
	hasReview := false
	for _, item := range weighted {
		if item.rating != 0 {
			hasReview = true
		}
		total += item.weight * ratingFactor(item.rating)
	}
	if !hasReview {
		return nil
	}
	value := clampInt(int(math.Round(total)), -20, 20)
	return &value
}

func ratingFactor(rating int) float64 {
	switch rating {
	case 1:
		return -1
	case 2:
		return -0.5
	case 4:
		return 0.5
	case 5:
		return 1
	default:
		return 0
	}
}

func mustHaveState(apartment *models.Apartment, prefs models.Preferences) models.MustHaveState {
	state := models.MustHaveMatches
	checks := []struct {
		importance models.Importance
		value      models.FeatureValue
	}{
		{prefs.ElevatorImportance, apartment.Elevator},
		{prefs.DoormanImportance, apartment.Doorman},
		{prefs.LiveInSuperImportance, apartment.LiveInSuper},
		{prefs.DishwasherImportance, apartment.Dishwasher},
	}
	for _, check := range checks {
		if check.importance != models.ImportanceMustHave {
			continue
		}
		switch check.value {
		case models.FeatureNo:
			return models.MustHaveFails
		case models.FeatureUnknown:
			state = models.MustHaveUnresolved
		}
	}
	if prefs.LaundryImportance == models.ImportanceMustHave {
		switch apartment.Laundry {
		case models.LaundryNone:
			return models.MustHaveFails
		case models.LaundryUnknown:
			state = models.MustHaveUnresolved
		}
	}
	return state
}

// usedFallback returns true if any of the major data sources used a non-route-based provider.
// Empty Provider strings indicate fallback (haversine for location, manual entry for vendor).
func usedFallback(vendor models.VendorResult, commute models.CommuteResult, subway models.SubwayScoringResult, poi models.POIScoringResult) bool {
	if vendor.Provider == "" {
		return true
	}
	if commute.Provider == "" {
		return true
	}
	if subway.Provider == "" {
		return true
	}
	if poi.Provider == "" {
		return true
	}
	return false
}

func confidence(apartment *models.Apartment, vendor models.VendorResult, commute models.CommuteResult, subway models.SubwayScoringResult, poi models.POIScoringResult) models.Confidence {
	majorAvailable := 0
	hasCommute := commute.Minutes > 0
	if hasCommute {
		majorAvailable++
	}
	hasSubway := subway.NearestMinutes > 0
	if hasSubway {
		majorAvailable++
	}
	hasEssentials := nearestMinutes(poi.NearestMinutes, "grocery") > 0 || nearestMinutes(poi.NearestMinutes, "pharmacy") > 0
	if hasEssentials {
		majorAvailable++
	}

	// Low: one or more major inputs were partial or unavailable.
	if majorAvailable < 2 {
		return models.ConfidenceLow
	}

	// Medium: broadly scoreable but one or more important inputs used fallback logic or remained unresolved.
	if usedFallback(vendor, commute, subway, poi) {
		return models.ConfidenceMedium
	}

	// High: all major scoring inputs were available without fallback.
	return models.ConfidenceHigh
}

func commuteBand(minutes int) int {
	switch {
	case minutes <= 0:
		return 0
	case minutes <= 30:
		return 20
	case minutes <= 35:
		return 18
	case minutes <= 40:
		return 16
	case minutes <= 45:
		return 13
	case minutes <= 50:
		return 10
	case minutes <= 60:
		return 6
	case minutes <= 70:
		return 2
	default:
		return 0
	}
}

func subwayTimeBand(minutes int) int {
	switch {
	case minutes <= 0:
		return 0
	case minutes <= 4:
		return 12
	case minutes <= 6:
		return 10
	case minutes <= 8:
		return 8
	case minutes <= 10:
		return 6
	case minutes <= 12:
		return 3
	case minutes <= 15:
		return 1
	default:
		return 0
	}
}

func lineBand(lines int) int {
	switch {
	case lines >= 3:
		return 3
	case lines == 2:
		return 2
	case lines == 1:
		return 1
	default:
		return 0
	}
}

func groceryBand(minutes int) int {
	switch {
	case minutes <= 0:
		return 0
	case minutes <= 5:
		return 8
	case minutes <= 8:
		return 6
	case minutes <= 12:
		return 4
	case minutes <= 15:
		return 2
	default:
		return 0
	}
}

func pharmacyBand(minutes int) int {
	switch {
	case minutes <= 0:
		return 0
	case minutes <= 5:
		return 4
	case minutes <= 8:
		return 3
	case minutes <= 12:
		return 2
	case minutes <= 15:
		return 1
	default:
		return 0
	}
}

func redundancyBand(count int) int {
	switch {
	case count >= 4:
		return 3
	case count >= 2:
		return 2
	case count == 1:
		return 1
	default:
		return 0
	}
}

func essentialsNearbyCount(counts map[string]int) int {
	if counts == nil {
		return 0
	}
	return counts["grocery"] + counts["pharmacy"]
}

func nearestMinutes(values map[string]int, key string) int {
	if values == nil {
		return 0
	}
	return values[key]
}

func clampInt(value, min, max int) int {
	if value < min {
		return min
	}
	if value > max {
		return max
	}
	return value
}

func parseVendor(raw string) models.VendorResult {
	var out models.VendorResult
	_ = json.Unmarshal([]byte(raw), &out)
	return out
}

func parseCommute(raw string) models.CommuteResult {
	var out models.CommuteResult
	_ = json.Unmarshal([]byte(raw), &out)
	return out
}

func parseSubwayScoring(raw string) models.SubwayScoringResult {
	var out models.SubwayScoringResult
	_ = json.Unmarshal([]byte(raw), &out)
	return out
}

func parsePOIScoring(raw string) models.POIScoringResult {
	var out models.POIScoringResult
	_ = json.Unmarshal([]byte(raw), &out)
	if out.NearestMinutes == nil {
		out.NearestMinutes = map[string]int{}
	}
	return out
}

func parsePOIDisplay(raw string) models.POIDisplayResult {
	var out models.POIDisplayResult
	_ = json.Unmarshal([]byte(raw), &out)
	if out.Counts == nil {
		out.Counts = map[string]int{}
	}
	if out.NearestMinutes == nil {
		out.NearestMinutes = map[string]int{}
	}
	return out
}

func firstNonEmptyJSON(values ...string) string {
	for _, value := range values {
		if strings.TrimSpace(value) != "" {
			return value
		}
	}
	return ""
}

// scoringPayloadOrLegacy returns the dedicated scoring payload if present.
// Legacy shared payloads are only read when dedicated scoring payloads are absent,
// bounding the fallback to pre-split migration records.
func scoringPayloadOrLegacy(dedicated, legacy string) string {
	if strings.TrimSpace(dedicated) != "" {
		return dedicated
	}
	return legacy
}

func SummaryLines(apartment models.Apartment) []string {
	lines := []string{}
	if apartment.Computed.CommuteMinutes > 0 {
		lines = append(lines, "Commute: "+itoa(apartment.Computed.CommuteMinutes)+" min")
	}
	if apartment.Computed.NearestSubwayMinutes > 0 {
		lines = append(lines, "Subway: "+itoa(apartment.Computed.NearestSubwayMinutes)+" min")
	}
	if apartment.Rent > 0 {
		lines = append(lines, "Rent: $"+strings.TrimSuffix(strings.TrimSuffix(formatFloat(apartment.Rent), ".00"), ".0"))
	}
	return lines
}

func itoa(v int) string            { return strconv.Itoa(v) }
func formatFloat(v float64) string { return strconv.FormatFloat(v, 'f', 2, 64) }
