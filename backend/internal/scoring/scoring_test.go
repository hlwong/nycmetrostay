package scoring

import (
	"testing"

	"nycmetrostay/backend/internal/models"
)

func TestLocationFitBands(t *testing.T) {
	apartment := &models.Apartment{}
	apartment.CommutePayloadJSON = `{"minutes":38}`
	apartment.SubwayScoringPayloadJSON = `{"nearestMinutes":7,"nearbyLines":2}`
	apartment.POIScoringPayloadJSON = `{"nearestMinutes":{"grocery":6,"pharmacy":11},"essentialsNearbyCount":3}`
	apartment.POIDisplayPayloadJSON = `{"radiusMiles":1,"counts":{"grocery":2,"pharmacy":1},"nearestMinutes":{"grocery":6,"pharmacy":11}}`
	Apply(apartment, models.DefaultPreferences())

	if apartment.LocationFit != 36 {
		t.Fatalf("expected location fit 36, got %d", apartment.LocationFit)
	}
}

func TestApartmentSpecFitUnknownMustHave(t *testing.T) {
	prefs := models.DefaultPreferences()
	apartment := &models.Apartment{
		Rent:        3800,
		Bedrooms:    2,
		Bathrooms:   1.5,
		SquareFeet:  800,
		Elevator:    models.FeatureUnknown,
		Laundry:     models.LaundryInBuilding,
		Dishwasher:  models.FeatureUnknown,
		Doorman:     models.FeatureUnknown,
		LiveInSuper: models.FeatureUnknown,
	}
	Apply(apartment, prefs)
	if apartment.MustHaveState != models.MustHaveUnresolved {
		t.Fatalf("expected unresolved must-have, got %s", apartment.MustHaveState)
	}
	if apartment.ApartmentSpecFit <= 0 {
		t.Fatalf("expected positive apartment spec fit, got %d", apartment.ApartmentSpecFit)
	}
}

func TestReviewAdjustment(t *testing.T) {
	apartment := &models.Apartment{LayoutSpaceRating: 2, BuildingCommonRating: 4, StreetNoiseRating: 1, ValueAfterSeeingRating: 3}
	Apply(apartment, models.DefaultPreferences())
	if apartment.ReviewAdjustment == nil || *apartment.ReviewAdjustment != -6 {
		t.Fatalf("expected review adjustment -6, got %v", apartment.ReviewAdjustment)
	}
}

func TestNoReviewLeavesFinalDecisionNil(t *testing.T) {
	apartment := &models.Apartment{Rent: 3600, Bedrooms: 2, Bathrooms: 1.5, SquareFeet: 850, Elevator: models.FeatureYes, Laundry: models.LaundryInBuilding, Doorman: models.FeatureUnknown, LiveInSuper: models.FeatureUnknown, Dishwasher: models.FeatureYes}
	Apply(apartment, models.DefaultPreferences())
	if apartment.ReviewAdjustment != nil {
		t.Fatalf("expected nil review adjustment without review data, got %v", apartment.ReviewAdjustment)
	}
	if apartment.FinalDecisionScore != nil {
		t.Fatalf("expected nil final decision score without review data, got %v", apartment.FinalDecisionScore)
	}
}

func TestConfidenceFallsWhenMajorInputsMissing(t *testing.T) {
	apartment := &models.Apartment{}
	Apply(apartment, models.DefaultPreferences())
	if apartment.Confidence != models.ConfidenceLow {
		t.Fatalf("expected low confidence, got %s", apartment.Confidence)
	}

	apartment.SubwayScoringPayloadJSON = `{"nearestMinutes":9,"nearbyLines":2}`
	apartment.POIScoringPayloadJSON = `{"nearestMinutes":{"grocery":7},"essentialsNearbyCount":1}`
	Apply(apartment, models.DefaultPreferences())
	if apartment.Confidence != models.ConfidenceMedium {
		t.Fatalf("expected medium confidence, got %s", apartment.Confidence)
	}
}

func TestScoringIgnoresLegacyPayloadWhenDedicatedExists(t *testing.T) {
	prefs := models.DefaultPreferences()
	apartment := &models.Apartment{}

	// Legacy shared payloads contain different values.
	apartment.SubwayPayloadJSON = `{"nearestMinutes":3,"nearbyLines":5}`
	apartment.POIPayloadJSON = `{"nearestMinutes":{"grocery":2,"pharmacy":4},"essentialsNearbyCount":10}`

	// Dedicated scoring payloads have distinct, intentionally different values.
	apartment.SubwayScoringPayloadJSON = `{"nearestMinutes":11,"nearbyLines":1}`
	apartment.POIScoringPayloadJSON = `{"nearestMinutes":{"grocery":14,"pharmacy":9},"essentialsNearbyCount":1}`

	Apply(apartment, prefs)

	if apartment.Computed.NearestSubwayMinutes != 11 {
		t.Fatalf("expected subway nearestMinutes 11 from dedicated payload, got %d", apartment.Computed.NearestSubwayMinutes)
	}

	if apartment.Computed.NearestGroceryMinutes != 14 {
		t.Fatalf("expected grocery nearestMinutes 14 from dedicated payload, got %d", apartment.Computed.NearestGroceryMinutes)
	}

	if apartment.Computed.NearestPharmacyMinutes != 9 {
		t.Fatalf("expected pharmacy nearestMinutes 9 from dedicated payload, got %d", apartment.Computed.NearestPharmacyMinutes)
	}

	if apartment.Computed.EssentialsNearbyCount != 1 {
		t.Fatalf("expected essentialsNearbyCount 1 from dedicated payload, got %d", apartment.Computed.EssentialsNearbyCount)
	}
}

func TestLegacyPayloadUsedWhenDedicatedIsAbsent(t *testing.T) {
	prefs := models.DefaultPreferences()
	apartment := &models.Apartment{}

	// Only legacy shared payloads are populated.
	apartment.SubwayPayloadJSON = `{"nearestMinutes":8,"nearbyLines":3}`
	apartment.POIPayloadJSON = `{"nearestMinutes":{"grocery":7,"pharmacy":6},"essentialsNearbyCount":2}`
	apartment.POIDisplayPayloadJSON = `{"radiusMiles":1,"counts":{},"nearestMinutes":{}}`

	Apply(apartment, prefs)

	if apartment.Computed.NearestSubwayMinutes != 8 {
		t.Fatalf("expected subway nearestMinutes 8 from legacy fallback, got %d", apartment.Computed.NearestSubwayMinutes)
	}

	if apartment.Computed.NearestGroceryMinutes != 7 {
		t.Fatalf("expected grocery nearestMinutes 7 from legacy fallback, got %d", apartment.Computed.NearestGroceryMinutes)
	}

	if apartment.Computed.EssentialsNearbyCount != 2 {
		t.Fatalf("expected essentialsNearbyCount 2 from legacy fallback, got %d", apartment.Computed.EssentialsNearbyCount)
	}
}

func TestLocationFitNormalizesWhenCommuteMissing(t *testing.T) {
    // All inputs present: should give same result as before (36)
    apartment := &models.Apartment{}
    apartment.CommutePayloadJSON = `{"minutes":38}`
    apartment.SubwayScoringPayloadJSON = `{"nearestMinutes":7,"nearbyLines":2}`
    apartment.POIScoringPayloadJSON = `{"nearestMinutes":{"grocery":6,"pharmacy":11},"essentialsNearbyCount":3}`
    apartment.POIDisplayPayloadJSON = `{"radiusMiles":1,"counts":{},"nearestMinutes":{}}`
    Apply(apartment, models.DefaultPreferences())

    if apartment.LocationFit != 36 {
        t.Fatalf("expected location fit 36 with all inputs, got %d", apartment.LocationFit)
    }

    // Commute missing: should normalize using only subway+essentials
    apartment2 := &models.Apartment{}
    apartment2.SubwayScoringPayloadJSON = `{"nearestMinutes":7,"nearbyLines":2}`
    apartment2.POIScoringPayloadJSON = `{"nearestMinutes":{"grocery":6,"pharmacy":11},"essentialsNearbyCount":3}`
    apartment2.POIDisplayPayloadJSON = `{"radiusMiles":1,"counts":{},"nearestMinutes":{}}`
    Apply(apartment2, models.DefaultPreferences())

    // subwayPoints=10 (8+2), essentialsPoints=10 (6+2+2)
    // earned=20, available=30 → 50*20/30 = 33.33 → rounds to 33
    if apartment2.LocationFit != 33 {
        t.Fatalf("expected location fit 33 with commute missing (normalized), got %d", apartment2.LocationFit)
    }

    // All inputs missing: should be 0
    apartment3 := &models.Apartment{}
    apartment3.POIDisplayPayloadJSON = `{"radiusMiles":1,"counts":{},"nearestMinutes":{}}`
    Apply(apartment3, models.DefaultPreferences())

    if apartment3.LocationFit != 0 {
        t.Fatalf("expected location fit 0 with no inputs, got %d", apartment3.LocationFit)
    }
}

func TestConfidenceWithRouteBasedProviders(t *testing.T) {
	apartment := &models.Apartment{}

	// All inputs have route-based Providers including vendor → should be High confidence
	commute := models.CommuteResult{Minutes: 38, Provider: "google_directions"}
	subway := models.SubwayScoringResult{NearestMinutes: 7, NearbyLines: 2, Provider: "route-based"}
	poi := models.POIScoringResult{
		NearestMinutes:        map[string]int{"grocery": 6, "pharmacy": 11},
		EssentialsNearbyCount: 3,
		Provider:              "route-based",
	}
	vendor := models.VendorResult{Provider: "rentcast"}

	conf := confidence(apartment, vendor, commute, subway, poi)

	if conf != models.ConfidenceHigh {
		t.Fatalf("expected high confidence with route-based providers including vendor, got %s", conf)
	}
}

func TestConfidenceWithHaversineFallback(t *testing.T) {
	// Create an apartment with non-zero data but empty Provider (simulating haversine fallback).
	// We do this by constructing the result structs directly since the API layer
	// is not invoked in unit tests.
	apartment := &models.Apartment{}

	commute := models.CommuteResult{Minutes: 38, Provider: ""} // empty = haversine fallback
	subway := models.SubwayScoringResult{NearestMinutes: 7, NearbyLines: 2, Provider: "route-based"}
	poi := models.POIScoringResult{
		NearestMinutes: map[string]int{"grocery": 6, "pharmacy": 11},
		EssentialsNearbyCount: 3,
		Provider:          "", // empty = haversine fallback
	}

	// Call confidence directly (not via Apply which sets Provider from JSON)
	conf := confidence(apartment, models.VendorResult{}, commute, subway, poi)

	// Should be Medium because some inputs used fallback (empty Provider)
	if conf != models.ConfidenceMedium {
		t.Fatalf("expected medium confidence with haversine fallback, got %s", conf)
	}
}

func TestConfidenceWithNoData(t *testing.T) {
	apartment := &models.Apartment{}

	// All zero values → should be Low
	conf := confidence(apartment, models.VendorResult{},
		models.CommuteResult{}, models.SubwayScoringResult{}, models.POIScoringResult{})

	if conf != models.ConfidenceLow {
		t.Fatalf("expected low confidence with no data, got %s", conf)
	}
}

func TestConfidenceManualOnlyWithGoodLocation(t *testing.T) {
	// Manual-only apartment (no vendor enrichment) with good location data → Medium confidence
	apartment := &models.Apartment{}

	vendor := models.VendorResult{Provider: ""} // empty = manual entry, no RentCast enrichment
	commute := models.CommuteResult{Minutes: 38, Provider: "google_directions"}
	subway := models.SubwayScoringResult{NearestMinutes: 7, NearbyLines: 2, Provider: "route-based"}
	poi := models.POIScoringResult{
		NearestMinutes:        map[string]int{"grocery": 6, "pharmacy": 11},
		EssentialsNearbyCount: 3,
		Provider:              "route-based",
	}

	conf := confidence(apartment, vendor, commute, subway, poi)

	if conf != models.ConfidenceMedium {
		t.Fatalf("expected medium confidence for manual-only apartment with good location data, got %s", conf)
	}
}

func TestConfidenceVendorEnrichedWithGoodLocation(t *testing.T) {
	// Vendor-enriched apartment with good location data → High confidence
	apartment := &models.Apartment{}

	vendor := models.VendorResult{Provider: "rentcast"} // RentCast enrichment successful
	commute := models.CommuteResult{Minutes: 38, Provider: "google_directions"}
	subway := models.SubwayScoringResult{NearestMinutes: 7, NearbyLines: 2, Provider: "route-based"}
	poi := models.POIScoringResult{
		NearestMinutes:        map[string]int{"grocery": 6, "pharmacy": 11},
		EssentialsNearbyCount: 3,
		Provider:              "route-based",
	}

	conf := confidence(apartment, vendor, commute, subway, poi)

	if conf != models.ConfidenceHigh {
		t.Fatalf("expected high confidence for vendor-enriched apartment with good location data, got %s", conf)
	}
}

func TestConfidenceVendorPartialEnrichment(t *testing.T) {
	// Vendor returns partial data but Provider is set → still counts as verified source
	apartment := &models.Apartment{}

	vendor := models.VendorResult{Provider: "rentcast"} // RentCast provided some data (even if incomplete)
	commute := models.CommuteResult{Minutes: 38, Provider: "google_directions"}
	subway := models.SubwayScoringResult{NearestMinutes: 7, NearbyLines: 2, Provider: "route-based"}
	poi := models.POIScoringResult{
		NearestMinutes:        map[string]int{"grocery": 6, "pharmacy": 11},
		EssentialsNearbyCount: 3,
		Provider:              "route-based",
	}

	conf := confidence(apartment, vendor, commute, subway, poi)

	if conf != models.ConfidenceHigh {
		t.Fatalf("expected high confidence when vendor has Provider (partial enrichment still counts as verified), got %s", conf)
	}
}
