package data

import (
	"encoding/json"
	"fmt"
	"os"
	"path/filepath"
	"reflect"
	"testing"
	"time"

	"nycmetrostay/backend/internal/models"
)

func newTestStore(t *testing.T) *Store {
	t.Helper()
	store, err := Open(filepath.Join(t.TempDir(), "test.db"))
	if err != nil {
		t.Fatalf("open store: %v", err)
	}
	t.Cleanup(func() { store.Close() })
	return store
}

func newTestStoreWithPath(t *testing.T) (*Store, string) {
	t.Helper()
	path := filepath.Join(t.TempDir(), "test.db")
	store, err := Open(path)
	if err != nil {
		t.Fatalf("open store: %v", err)
	}
	t.Cleanup(func() { store.Close() })
	return store, path
}

func mustJSON(v any) string {
	b, _ := json.Marshal(v)
	return string(b)
}

func seedFullApartment() *models.Apartment {
	now := time.Now().UTC()
	ra := 5
	fd := 85
	return &models.Apartment{
		AddressInput:             "145 Bergen St, Brooklyn, NY",
		AddressNormalized:        "145 Bergen St, Brooklyn, NY",
		ListingURL:               "https://example.com/listing/1",
		SourceName:               "RentCast",
		SourceListingID:          "RC-12345",
		Rent:                     3800,
		Bedrooms:                 2,
		Bathrooms:                1.5,
		SquareFeet:               820,
		Elevator:                 models.FeatureYes,
		Laundry:                  models.LaundryInBuilding,
		Doorman:                  models.FeatureUnknown,
		LiveInSuper:              models.FeatureUnknown,
		Dishwasher:               models.FeatureYes,
		Latitude:                 40.68,
		Longitude:                -73.95,
		VendorPayloadJSON:        mustJSON(models.VendorResult{Provider: "RentCast", Rent: 3800}),
		GeocodePayloadJSON:       mustJSON(models.GeocodeResult{NormalizedAddress: "145 Bergen St, Brooklyn, NY"}),
		CommutePayloadJSON:       mustJSON(models.CommuteResult{Minutes: 38}),
		SubwayScoringPayloadJSON: mustJSON(models.SubwayScoringResult{NearestMinutes: 7, NearbyLines: 2}),
		POIScoringPayloadJSON:    mustJSON(models.POIScoringResult{NearestMinutes: map[string]int{"grocery": 6, "pharmacy": 11}, EssentialsNearbyCount: 3}),
		POIDisplayPayloadJSON:    mustJSON(models.POIDisplayResult{RadiusMiles: 1, Counts: map[string]int{"grocery": 2, "pharmacy": 1}}),
		WorkflowStatus:           models.WorkflowNew,
		PositiveTags:             []string{"rooftop", "new"},
		WarningTags:              []string{"noise"},
		ShortNote:                "Great location",
		DetailedNote:             "Near subway and parks",
		LayoutSpaceRating:        4,
		BuildingCommonRating:     3,
		StreetNoiseRating:        2,
		ValueAfterSeeingRating:   4,
		MustHaveState:            models.MustHaveMatches,
		Confidence:               models.ConfidenceHigh,
		SearchFitScore:           80,
		LocationFit:              36,
		ApartmentSpecFit:         75,
		ReviewAdjustment:         &ra,
		FinalDecisionScore:       &fd,
		VendorRefreshedAt:        &now,
		GeocodedAt:               &now,
		CommuteRefreshedAt:       &now,
		SubwayRefreshedAt:        &now,
		POIScoringRefreshedAt:    &now,
		POIDisplayRefreshedAt:    &now,
		POIRefreshedAt:           &now,
		ReviewedAt:               &now,
	}
}

func seedMinimalApartment() *models.Apartment {
	return &models.Apartment{
		AddressInput: "123 Example St, Brooklyn, NY",
		Rent:         2500,
		Bedrooms:     1,
		Bathrooms:    1,
		SquareFeet:   500,
	}
}

func assertEqual[T comparable](t *testing.T, name string, want, got T) {
	t.Helper()
	if want != got {
		t.Fatalf("%s: want %v, got %v", name, want, got)
	}
}

func assertEqualSlice[T comparable](t *testing.T, name string, want, got []T) {
	t.Helper()
	if len(want) != len(got) {
		t.Fatalf("%s: len want %d, got %d", name, len(want), len(got))
	}
	for i := range want {
		if want[i] != got[i] {
			t.Fatalf("%s[%d]: want %v, got %v", name, i, want[i], got[i])
		}
	}
}

func assertNil(t *testing.T, name string, val any) {
	t.Helper()
	rv := reflect.ValueOf(val)
	if rv.Kind() == reflect.Ptr && rv.IsNil() {
		return
	}
	if val != nil {
		t.Fatalf("%s: want nil, got %v", name, val)
	}
}

func assertNotNil(t *testing.T, name string, val any) {
	t.Helper()
	if val == nil {
		t.Fatalf("%s: want non-nil, got nil", name)
	}
}

// ── Task 2: Open and migration tests ──

func TestOpenCreatesTablesAndSeedsScoring(t *testing.T) {
	store := newTestStore(t)

	// Verify scoring table has a seeded row.
	prefs, err := store.GetScoring(t.Context())
	if err != nil {
		t.Fatalf("get scoring: %v", err)
	}
	assertEqual(t, "budget_min", prefs.BudgetMin, 2500)
	assertEqual(t, "budget_max", prefs.BudgetMax, 4000)
	assertEqual(t, "bedrooms_min", prefs.BedroomsMin, 2)
	assertEqual(t, "poi_radius_miles", prefs.POIRadiusMiles, float64(1))
}

func TestOpenSkipsSeedingWhenScoringExist(t *testing.T) {
	store, path := newTestStoreWithPath(t)

	// Overwrite defaults.
	err := store.SaveScoring(t.Context(), models.Scoring{
		BudgetMin: 9999, BudgetMax: 99999,
	})
	if err != nil {
		t.Fatalf("save scoring: %v", err)
	}

	// Open a fresh store pointing to the same file.
	freshStore, err := Open(path)
	if err != nil {
		t.Fatalf("open fresh store: %v", err)
	}
	defer freshStore.Close()

	prefs, err := freshStore.GetScoring(t.Context())
	if err != nil {
		t.Fatalf("get scoring: %v", err)
	}
	assertEqual(t, "budget_min preserved", prefs.BudgetMin, 9999)
}

// ── Task 3: Scoring CRUD tests ──

func TestScoringRoundTrip(t *testing.T) {
	store := newTestStore(t)

	prefs := models.Scoring{
		BudgetMin: 3000, BudgetMax: 5000,
		SquareFeetMin: 700, SquareFeetIdeal: 1100,
		BedroomsMin: 1, BedroomsMax: 2,
		BathroomsMin: 1, BathroomsMax: 1.5,
		ElevatorImportance:     models.ImportanceMustHave,
		LaundryImportance:      models.ImportanceNiceToHave,
		LaundryInUnitPreferred: true,
		DoormanImportance:      models.ImportanceDontCare,
		LiveInSuperImportance:  models.ImportanceDontCare,
		DishwasherImportance:   models.ImportanceNiceToHave,
		POIRadiusMiles:         1.5,
		CommuteDestination:     "350 5th Ave, New York, NY",
		CommuteArriveByHour:    9,
		CommuteArriveByMinute:  30,
	}

	err := store.SaveScoring(t.Context(), prefs)
	if err != nil {
		t.Fatalf("save scoring: %v", err)
	}

	got, err := store.GetScoring(t.Context())
	if err != nil {
		t.Fatalf("get scoring: %v", err)
	}

	assertEqual(t, "BudgetMin", got.BudgetMin, prefs.BudgetMin)
	assertEqual(t, "BudgetMax", got.BudgetMax, prefs.BudgetMax)
	assertEqual(t, "SquareFeetMin", got.SquareFeetMin, prefs.SquareFeetMin)
	assertEqual(t, "SquareFeetIdeal", got.SquareFeetIdeal, prefs.SquareFeetIdeal)
	assertEqual(t, "BedroomsMin", got.BedroomsMin, prefs.BedroomsMin)
	assertEqual(t, "BedroomsMax", got.BedroomsMax, prefs.BedroomsMax)
	assertEqual(t, "BathroomsMin", got.BathroomsMin, prefs.BathroomsMin)
	assertEqual(t, "BathroomsMax", got.BathroomsMax, prefs.BathroomsMax)
	assertEqual(t, "ElevatorImportance", got.ElevatorImportance, prefs.ElevatorImportance)
	assertEqual(t, "LaundryImportance", got.LaundryImportance, prefs.LaundryImportance)
	assertEqual(t, "LaundryInUnitPreferred", got.LaundryInUnitPreferred, prefs.LaundryInUnitPreferred)
	assertEqual(t, "DoormanImportance", got.DoormanImportance, prefs.DoormanImportance)
	assertEqual(t, "LiveInSuperImportance", got.LiveInSuperImportance, prefs.LiveInSuperImportance)
	assertEqual(t, "DishwasherImportance", got.DishwasherImportance, prefs.DishwasherImportance)
	assertEqual(t, "POIRadiusMiles", got.POIRadiusMiles, prefs.POIRadiusMiles)
	assertEqual(t, "CommuteDestination", got.CommuteDestination, prefs.CommuteDestination)
	assertEqual(t, "CommuteArriveByHour", got.CommuteArriveByHour, prefs.CommuteArriveByHour)
	assertEqual(t, "CommuteArriveByMinute", got.CommuteArriveByMinute, prefs.CommuteArriveByMinute)
}

func TestScoringBooleanRoundTrip(t *testing.T) {
	store := newTestStore(t)

	// Save with true.
	err := store.SaveScoring(t.Context(), models.Scoring{LaundryInUnitPreferred: true})
	if err != nil {
		t.Fatalf("save scoring: %v", err)
	}
	got, err := store.GetScoring(t.Context())
	if err != nil {
		t.Fatalf("get scoring: %v", err)
	}
	assertEqual(t, "LaundryInUnitPreferred=true", got.LaundryInUnitPreferred, true)

	// Save with false.
	err = store.SaveScoring(t.Context(), models.Scoring{LaundryInUnitPreferred: false})
	if err != nil {
		t.Fatalf("save scoring: %v", err)
	}
	got, err = store.GetScoring(t.Context())
	if err != nil {
		t.Fatalf("get scoring: %v", err)
	}
	assertEqual(t, "LaundryInUnitPreferred=false", got.LaundryInUnitPreferred, false)
}

func TestScoringUpsert(t *testing.T) {
	store := newTestStore(t)

	err := store.SaveScoring(t.Context(), models.Scoring{BudgetMin: 2000})
	if err != nil {
		t.Fatalf("save scoring: %v", err)
	}

	err = store.SaveScoring(t.Context(), models.Scoring{BudgetMin: 3000, BudgetMax: 5000})
	if err != nil {
		t.Fatalf("save scoring: %v", err)
	}

	got, err := store.GetScoring(t.Context())
	if err != nil {
		t.Fatalf("get scoring: %v", err)
	}
	assertEqual(t, "BudgetMin updated", got.BudgetMin, 3000)
	assertEqual(t, "BudgetMax updated", got.BudgetMax, 5000)
}

// ── Task 4: Apartment CRUD tests ──

func TestCreateApartmentReturnsCorrectID(t *testing.T) {
	store := newTestStore(t)

	apt := seedMinimalApartment()
	id, err := store.CreateApartment(t.Context(), apt)
	if err != nil {
		t.Fatalf("create apartment: %v", err)
	}
	if id <= 0 {
		t.Fatalf("expected positive ID, got %d", id)
	}

	got, err := store.GetApartment(t.Context(), id)
	if err != nil {
		t.Fatalf("get apartment: %v", err)
	}
	assertEqual(t, "ID matches", got.ID, id)
}

func TestFullApartmentRoundTrip(t *testing.T) {
	store := newTestStore(t)

	original := seedFullApartment()
	id, err := store.CreateApartment(t.Context(), original)
	if err != nil {
		t.Fatalf("create apartment: %v", err)
	}

	got, err := store.GetApartment(t.Context(), id)
	if err != nil {
		t.Fatalf("get apartment: %v", err)
	}

	assertEqual(t, "AddressInput", got.AddressInput, original.AddressInput)
	assertEqual(t, "AddressNormalized", got.AddressNormalized, original.AddressNormalized)
	assertEqual(t, "ListingURL", got.ListingURL, original.ListingURL)
	assertEqual(t, "SourceName", got.SourceName, original.SourceName)
	assertEqual(t, "SourceListingID", got.SourceListingID, original.SourceListingID)
	assertEqual(t, "Rent", got.Rent, original.Rent)
	assertEqual(t, "Bedrooms", got.Bedrooms, original.Bedrooms)
	assertEqual(t, "Bathrooms", got.Bathrooms, original.Bathrooms)
	assertEqual(t, "SquareFeet", got.SquareFeet, original.SquareFeet)
	assertEqual(t, "Elevator", got.Elevator, original.Elevator)
	assertEqual(t, "Laundry", got.Laundry, original.Laundry)
	assertEqual(t, "Doorman", got.Doorman, original.Doorman)
	assertEqual(t, "LiveInSuper", got.LiveInSuper, original.LiveInSuper)
	assertEqual(t, "Dishwasher", got.Dishwasher, original.Dishwasher)
	assertEqual(t, "Latitude", got.Latitude, original.Latitude)
	assertEqual(t, "Longitude", got.Longitude, original.Longitude)
	assertEqual(t, "WorkflowStatus", got.WorkflowStatus, original.WorkflowStatus)
	assertEqual(t, "ShortNote", got.ShortNote, original.ShortNote)
	assertEqual(t, "DetailedNote", got.DetailedNote, original.DetailedNote)
	assertEqual(t, "LayoutSpaceRating", got.LayoutSpaceRating, original.LayoutSpaceRating)
	assertEqual(t, "BuildingCommonRating", got.BuildingCommonRating, original.BuildingCommonRating)
	assertEqual(t, "StreetNoiseRating", got.StreetNoiseRating, original.StreetNoiseRating)
	assertEqual(t, "ValueAfterSeeingRating", got.ValueAfterSeeingRating, original.ValueAfterSeeingRating)
	assertEqual(t, "MustHaveState", got.MustHaveState, original.MustHaveState)
	assertEqual(t, "Confidence", got.Confidence, original.Confidence)
	assertEqual(t, "SearchFitScore", got.SearchFitScore, original.SearchFitScore)
	assertEqual(t, "LocationFit", got.LocationFit, original.LocationFit)
	assertEqual(t, "ApartmentSpecFit", got.ApartmentSpecFit, original.ApartmentSpecFit)
}

func TestRoutePolylineRoundTrip(t *testing.T) {
	store := newTestStore(t)

	polyline := models.RoutePolyline{
		Encoded:    "abc123",
		Precision:  1,
		Duration:   1530,
		Distance:   8200,
		StepsCount: 12,
	}
	apt := seedMinimalApartment()
	apt.RoutePolylineJSON = mustJSON(polyline)

	id, err := store.CreateApartment(t.Context(), apt)
	if err != nil {
		t.Fatalf("create apartment: %v", err)
	}

	got, err := store.GetApartment(t.Context(), id)
	if err != nil {
		t.Fatalf("get apartment: %v", err)
	}
	assertEqual(t, "RoutePolylineJSON", got.RoutePolylineJSON, mustJSON(polyline))

	raw, err := store.GetRoutePolyline(t.Context(), id)
	if err != nil {
		t.Fatalf("get route polyline: %v", err)
	}
	assertEqual(t, "route polyline raw json", string(raw), mustJSON(polyline))
}

func TestPOIPointsPersistReplaceAndSort(t *testing.T) {
	store := newTestStore(t)

	id, err := store.CreateApartment(t.Context(), seedMinimalApartment())
	if err != nil {
		t.Fatalf("create apartment: %v", err)
	}

	first := []models.POIPoint{
		{Name: "Far", Type: "restaurant", Latitude: 1, Longitude: 1, DistanceM: 300, OSMID: 10},
		{Name: "Near", Type: "restaurant", Latitude: 2, Longitude: 2, DistanceM: 50, OSMID: 11},
	}
	if err := store.InsertPOIPoints(t.Context(), id, first); err != nil {
		t.Fatalf("insert poi points: %v", err)
	}

	got, err := store.GetPOIPoints(t.Context(), id)
	if err != nil {
		t.Fatalf("get poi points: %v", err)
	}
	if len(got) != 2 {
		t.Fatalf("expected 2 poi points, got %d", len(got))
	}
	assertEqual(t, "first poi sorted by distance", got[0].Name, "Near")
	assertEqual(t, "second poi sorted by distance", got[1].Name, "Far")

	replacement := []models.POIPoint{
		{Name: "Only", Type: "coffee", Latitude: 3, Longitude: 3, DistanceM: 25, OSMID: 12},
	}
	if err := store.InsertPOIPoints(t.Context(), id, replacement); err != nil {
		t.Fatalf("replace poi points: %v", err)
	}

	got, err = store.GetPOIPoints(t.Context(), id)
	if err != nil {
		t.Fatalf("get poi points after replace: %v", err)
	}
	if len(got) != 1 {
		t.Fatalf("expected 1 poi point after replace, got %d", len(got))
	}
	assertEqual(t, "replacement poi name", got[0].Name, "Only")
	assertEqual(t, "replacement poi type", got[0].Type, "coffee")
}

func TestGetMapDataIncludesRetainedGeometry(t *testing.T) {
	store := newTestStore(t)

	polyline := models.RoutePolyline{
		Encoded:    "encoded-route",
		Precision:  1,
		Duration:   1380,
		Distance:   6400,
		StepsCount: 8,
	}
	apt := seedFullApartment()
	apt.CommutePayloadJSON = mustJSON(models.CommuteResult{Minutes: 23})
	apt.RoutePolylineJSON = mustJSON(polyline)
	id, err := store.CreateApartment(t.Context(), apt)
	if err != nil {
		t.Fatalf("create apartment: %v", err)
	}
	if err := store.InsertPOIPoints(t.Context(), id, []models.POIPoint{
		{Name: "Coffee", Type: "coffee", Latitude: 1, Longitude: 1, DistanceM: 20, OSMID: 21},
	}); err != nil {
		t.Fatalf("insert poi points: %v", err)
	}

	got, err := store.GetMapData(t.Context())
	if err != nil {
		t.Fatalf("get map data: %v", err)
	}
	if len(got) != 1 {
		t.Fatalf("expected 1 map apartment, got %d", len(got))
	}
	assertEqual(t, "map data id", got[0].ID, id)
	assertEqual(t, "map data commute minutes", got[0].CommuteMinutes, 23)
	assertNotNil(t, "map data route polyline", got[0].RoutePolyline)
	assertEqual(t, "map data route encoded", got[0].RoutePolyline.Encoded, "encoded-route")
	if len(got[0].POIPoints) != 1 {
		t.Fatalf("expected 1 map poi point, got %d", len(got[0].POIPoints))
	}
	assertEqual(t, "map data poi type", got[0].POIPoints[0].Type, "coffee")
}

func TestGetScopedMapDataFiltersRequestedApartmentsAndReportsMissing(t *testing.T) {
	store := newTestStore(t)

	first := seedFullApartment()
	first.AddressInput = "11 Atlantic Ave, Brooklyn, NY"
	firstID, err := store.CreateApartment(t.Context(), first)
	if err != nil {
		t.Fatalf("create first apartment: %v", err)
	}
	if err := store.InsertPOIPoints(t.Context(), firstID, []models.POIPoint{
		{Name: "Market", Type: "grocery", Latitude: 40.68, Longitude: -73.95, DistanceM: 60, OSMID: 22},
	}); err != nil {
		t.Fatalf("insert first poi points: %v", err)
	}

	second := seedFullApartment()
	second.AddressInput = "22 Dean St, Brooklyn, NY"
	second.Latitude = 0
	second.Longitude = 0
	second.GeocodePayloadJSON = ""
	secondID, err := store.CreateApartment(t.Context(), second)
	if err != nil {
		t.Fatalf("create second apartment: %v", err)
	}

	third := seedFullApartment()
	third.AddressInput = "33 Hoyt St, Brooklyn, NY"
	third.RoutePolylineJSON = ""
	thirdID, err := store.CreateApartment(t.Context(), third)
	if err != nil {
		t.Fatalf("create third apartment: %v", err)
	}

	got, err := store.GetScopedMapData(
		t.Context(),
		[]int64{thirdID, 9999, secondID, firstID, thirdID},
	)
	if err != nil {
		t.Fatalf("get scoped map data: %v", err)
	}

	assertEqualSlice(
		t,
		"requested apartment ids",
		[]int64{thirdID, 9999, secondID, firstID},
		got.RequestedApartmentIDs,
	)
	assertEqualSlice(
		t,
		"missing apartment ids",
		[]int64{9999, secondID},
		got.MissingApartmentIDs,
	)
	if len(got.Data) != 2 {
		t.Fatalf("expected 2 scoped map apartments, got %d", len(got.Data))
	}
	assertEqual(t, "first scoped id", got.Data[0].ID, thirdID)
	assertEqual(t, "second scoped id", got.Data[1].ID, firstID)
	if got.Data[0].RoutePolyline != nil {
		t.Fatalf("expected third apartment route polyline to be nil")
	}
	if len(got.Data[1].POIPoints) != 1 {
		t.Fatalf("expected first apartment poi points to round trip")
	}
}

func TestGetScopedMapDataReturnsEmptyEnvelopeForEmptyRequest(t *testing.T) {
	store := newTestStore(t)

	got, err := store.GetScopedMapData(t.Context(), nil)
	if err != nil {
		t.Fatalf("get scoped map data: %v", err)
	}

	if len(got.Data) != 0 {
		t.Fatalf("expected no map apartments, got %d", len(got.Data))
	}
	assertEqualSlice(t, "requested apartment ids", []int64{}, got.RequestedApartmentIDs)
	assertEqualSlice(t, "missing apartment ids", []int64{}, got.MissingApartmentIDs)
}

func TestSaveApartmentUpdatesFieldsPreservingOthers(t *testing.T) {
	store := newTestStore(t)

	original := seedMinimalApartment()
	id, err := store.CreateApartment(t.Context(), original)
	if err != nil {
		t.Fatalf("create apartment: %v", err)
	}
	original.ID = id

	updated := original
	updated.Rent = 4000
	updated.Bedrooms = 2
	updated.ShortNote = "Updated note"

	err = store.SaveApartment(t.Context(), updated)
	if err != nil {
		t.Fatalf("save apartment: %v", err)
	}

	got, err := store.GetApartment(t.Context(), id)
	if err != nil {
		t.Fatalf("get apartment: %v", err)
	}

	assertEqual(t, "Rent updated", got.Rent, 4000)
	assertEqual(t, "Bedrooms updated", got.Bedrooms, 2)
	assertEqual(t, "ShortNote updated", got.ShortNote, "Updated note")
	// Unchanged fields.
	assertEqual(t, "Bathrooms preserved", got.Bathrooms, 1)
	assertEqual(t, "SquareFeet preserved", got.SquareFeet, 500)
}

func TestListApartmentsReturnsAll(t *testing.T) {
	store := newTestStore(t)

	for i := 0; i < 3; i++ {
		apt := seedMinimalApartment()
		apt.AddressInput = fmt.Sprintf("Address %d", i)
		_, err := store.CreateApartment(t.Context(), apt)
		if err != nil {
			t.Fatalf("create apartment %d: %v", i, err)
		}
	}

	list, err := store.ListApartments(t.Context())
	if err != nil {
		t.Fatalf("list apartments: %v", err)
	}
	if len(list) != 3 {
		t.Fatalf("expected 3 apartments, got %d", len(list))
	}
}

func TestListApartmentsOrderDescending(t *testing.T) {
	store := newTestStore(t)

	var ids []int64
	for i := 0; i < 3; i++ {
		apt := seedMinimalApartment()
		apt.AddressInput = fmt.Sprintf("Address %d", i)
		id, err := store.CreateApartment(t.Context(), apt)
		if err != nil {
			t.Fatalf("create apartment %d: %v", i, err)
		}
		ids = append(ids, id)
	}

	list, err := store.ListApartments(t.Context())
	if err != nil {
		t.Fatalf("list apartments: %v", err)
	}

	// Should be in DESC order: last created first.
	assertEqual(t, "first returned ID", list[0].ID, ids[2])
	assertEqual(t, "second returned ID", list[1].ID, ids[1])
	assertEqual(t, "third returned ID", list[2].ID, ids[0])
}

// ── Task 5: Apartment defaults tests ──

func TestEmptyWorkflowStatusDefaultsToNew(t *testing.T) {
	store := newTestStore(t)

	apt := seedMinimalApartment()
	apt.WorkflowStatus = ""

	_, err := store.CreateApartment(t.Context(), apt)
	if err != nil {
		t.Fatalf("create apartment: %v", err)
	}

	got, err := store.GetApartment(t.Context(), 1)
	if err != nil {
		t.Fatalf("get apartment: %v", err)
	}
	assertEqual(t, "WorkflowStatus default", got.WorkflowStatus, models.WorkflowNew)
}

func TestEmptyFeatureFieldsDefaultToUnknown(t *testing.T) {
	store := newTestStore(t)

	apt := seedMinimalApartment()
	apt.Elevator = ""
	apt.Laundry = ""
	apt.Doorman = ""
	apt.LiveInSuper = ""
	apt.Dishwasher = ""

	_, err := store.CreateApartment(t.Context(), apt)
	if err != nil {
		t.Fatalf("create apartment: %v", err)
	}

	got, err := store.GetApartment(t.Context(), 1)
	if err != nil {
		t.Fatalf("get apartment: %v", err)
	}
	assertEqual(t, "Elevator default", got.Elevator, models.FeatureUnknown)
	assertEqual(t, "Laundry default", got.Laundry, models.LaundryUnknown)
	assertEqual(t, "Doorman default", got.Doorman, models.FeatureUnknown)
	assertEqual(t, "LiveInSuper default", got.LiveInSuper, models.FeatureUnknown)
	assertEqual(t, "Dishwasher default", got.Dishwasher, models.FeatureUnknown)
}

// ── Task 6: JSON field round-trip tests ──

func TestTagsRoundTrip(t *testing.T) {
	store := newTestStore(t)

	apt := seedMinimalApartment()
	apt.PositiveTags = []string{"rooftop", "new", "renovated"}
	apt.WarningTags = []string{"noise", "high_floors"}

	id, err := store.CreateApartment(t.Context(), apt)
	if err != nil {
		t.Fatalf("create apartment: %v", err)
	}

	got, err := store.GetApartment(t.Context(), id)
	if err != nil {
		t.Fatalf("get apartment: %v", err)
	}
	assertEqualSlice(t, "PositiveTags", got.PositiveTags, []string{"rooftop", "new", "renovated"})
	assertEqualSlice(t, "WarningTags", got.WarningTags, []string{"noise", "high_floors"})
}

func TestEmptyTagsRoundTripAsEmptyArrays(t *testing.T) {
	store := newTestStore(t)

	apt := seedMinimalApartment()
	apt.PositiveTags = []string{}
	apt.WarningTags = []string{}

	id, err := store.CreateApartment(t.Context(), apt)
	if err != nil {
		t.Fatalf("create apartment: %v", err)
	}

	got, err := store.GetApartment(t.Context(), id)
	if err != nil {
		t.Fatalf("get apartment: %v", err)
	}

	// Empty slices should round-trip as empty slices, not nil.
	if got.PositiveTags == nil {
		t.Fatal("PositiveTags: want empty slice [], got nil")
	}
	if len(got.PositiveTags) != 0 {
		t.Fatalf("PositiveTags: want len 0, got %d", len(got.PositiveTags))
	}
	if got.WarningTags == nil {
		t.Fatal("WarningTags: want empty slice [], got nil")
	}
	if len(got.WarningTags) != 0 {
		t.Fatalf("WarningTags: want len 0, got %d", len(got.WarningTags))
	}
}

func TestVendorPayloadRoundTrip(t *testing.T) {
	store := newTestStore(t)

	vendorPayload := models.VendorResult{
		Provider:        "RentCast",
		SourceListingID: "RC-999",
		Rent:            3200,
		Bedrooms:        1,
		Bathrooms:       1,
		SquareFeet:      650,
		Elevator:        models.FeatureYes,
		Confidence:      models.ConfidenceHigh,
	}

	apt := seedMinimalApartment()
	apt.VendorPayloadJSON = mustJSON(vendorPayload)

	id, err := store.CreateApartment(t.Context(), apt)
	if err != nil {
		t.Fatalf("create apartment: %v", err)
	}

	got, err := store.GetApartment(t.Context(), id)
	if err != nil {
		t.Fatalf("get apartment: %v", err)
	}

	assertNotNil(t, "VendorSuggestion", got.VendorSuggestion)
	assertEqual(t, "VendorSuggestion.Provider", got.VendorSuggestion.Provider, "RentCast")
	assertEqual(t, "VendorSuggestion.Rent", got.VendorSuggestion.Rent, 3200)
	assertEqual(t, "VendorSuggestion.Bedrooms", got.VendorSuggestion.Bedrooms, 1)
}

func TestEmptyVendorPayloadLeavesSuggestionNil(t *testing.T) {
	store := newTestStore(t)

	apt := seedMinimalApartment()
	apt.VendorPayloadJSON = ""

	id, err := store.CreateApartment(t.Context(), apt)
	if err != nil {
		t.Fatalf("create apartment: %v", err)
	}

	got, err := store.GetApartment(t.Context(), id)
	if err != nil {
		t.Fatalf("get apartment: %v", err)
	}
	assertNil(t, "VendorSuggestion", got.VendorSuggestion)
}

// ── Task 7: Null timestamp tests ──

func TestSetTimestampsRoundTrip(t *testing.T) {
	store := newTestStore(t)

	ts1 := time.Date(2025, 4, 15, 10, 30, 0, 0, time.UTC)
	ts2 := time.Date(2025, 4, 16, 14, 45, 0, 0, time.UTC)

	apt := seedMinimalApartment()
	apt.GeocodedAt = &ts1
	apt.CommuteRefreshedAt = &ts2

	id, err := store.CreateApartment(t.Context(), apt)
	if err != nil {
		t.Fatalf("create apartment: %v", err)
	}

	got, err := store.GetApartment(t.Context(), id)
	if err != nil {
		t.Fatalf("get apartment: %v", err)
	}

	if got.GeocodedAt == nil {
		t.Fatal("GeocodedAt: want non-nil, got nil")
	}
	if got.CommuteRefreshedAt == nil {
		t.Fatal("CommuteRefreshedAt: want non-nil, got nil")
	}
	assertEqual(t, "GeocodedAt value", got.GeocodedAt.Format(time.RFC3339), ts1.Format(time.RFC3339))
	assertEqual(t, "CommuteRefreshedAt value", got.CommuteRefreshedAt.Format(time.RFC3339), ts2.Format(time.RFC3339))
}

func TestNilTimestampsRemainNil(t *testing.T) {
	store := newTestStore(t)

	apt := seedMinimalApartment()
	apt.GeocodedAt = nil
	apt.VendorRefreshedAt = nil
	apt.CommuteRefreshedAt = nil

	id, err := store.CreateApartment(t.Context(), apt)
	if err != nil {
		t.Fatalf("create apartment: %v", err)
	}

	got, err := store.GetApartment(t.Context(), id)
	if err != nil {
		t.Fatalf("get apartment: %v", err)
	}

	assertNil(t, "VendorRefreshedAt", got.VendorRefreshedAt)
	assertNil(t, "GeocodedAt", got.GeocodedAt)
	assertNil(t, "CommuteRefreshedAt", got.CommuteRefreshedAt)
}

func TestTimestampsStoredInRFC3339Format(t *testing.T) {
	store := newTestStore(t)

	ts := time.Date(2025, 12, 25, 8, 0, 0, 0, time.UTC)

	apt := seedMinimalApartment()
	apt.GeocodedAt = &ts

	id, err := store.CreateApartment(t.Context(), apt)
	if err != nil {
		t.Fatalf("create apartment: %v", err)
	}

	// Verify the raw DB value is RFC3339.
	var raw string
	err = store.db.QueryRowContext(t.Context(), `SELECT geocoded_at FROM apartments WHERE id=?`, id).Scan(&raw)
	if err != nil {
		t.Fatalf("query raw timestamp: %v", err)
	}
	assertEqual(t, "RFC3339 format", raw, ts.Format(time.RFC3339))
}

// ── Task 8: scanApartment edge case tests ──

func TestScanApartmentAllZeroRatingsYieldsNilReviewAdjustment(t *testing.T) {
	store := newTestStore(t)

	// Create an apartment with all ratings = 0.
	apt := seedMinimalApartment()
	apt.LayoutSpaceRating = 0
	apt.BuildingCommonRating = 0
	apt.StreetNoiseRating = 0
	apt.ValueAfterSeeingRating = 0

	id, err := store.CreateApartment(t.Context(), apt)
	if err != nil {
		t.Fatalf("create apartment: %v", err)
	}

	got, err := store.GetApartment(t.Context(), id)
	if err != nil {
		t.Fatalf("get apartment: %v", err)
	}
	assertNil(t, "ReviewAdjustment (all zero ratings)", got.ReviewAdjustment)
	assertNil(t, "FinalDecisionScore (all zero ratings)", got.FinalDecisionScore)
}

func TestScanApartmentNonZeroRatingWithZeroAdjustment(t *testing.T) {
	store := newTestStore(t)

	// Directly insert with layout_space_rating=4 (non-zero) but review_adjustment=0.
	// All other ratings default to 0. CreateApartment would set review_adjustment
	// based on ratings, so we bypass it to test the scan heuristic.
	_, err := store.db.ExecContext(t.Context(), `INSERT INTO apartments (
		address_input, rent, bedrooms, bathrooms, square_feet,
		elevator, laundry, doorman, live_in_super, dishwasher,
		latitude, longitude, workflow_status,
		layout_space_rating, review_adjustment, final_decision_score
	) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
		"123 Test St", 3000, 2, 1, 800,
		"yes", "in_building", "unknown", "unknown", "no",
		40.7, -73.9, "new",
		4, 0, 0,
	)
	if err != nil {
		t.Fatalf("insert test row: %v", err)
	}

	got, err := store.GetApartment(t.Context(), 1)
	if err != nil {
		t.Fatalf("get apartment: %v", err)
	}

	// layout_space_rating=4 means the heuristic sees a non-zero rating,
	// so it reconstructs *int(review_adjustment) = *int(0).
	if got.ReviewAdjustment == nil {
		t.Fatal("ReviewAdjustment: want *int(0), got nil")
	}
	if *got.ReviewAdjustment != 0 {
		t.Fatalf("ReviewAdjustment: want 0, got %d", *got.ReviewAdjustment)
	}
}

func TestScanApartmentEmptyVendorPayloadJSON(t *testing.T) {
	store := newTestStore(t)

	// Directly insert with empty vendor payload.
	_, err := store.db.ExecContext(t.Context(), `INSERT INTO apartments (
		address_input, rent, bedrooms, bathrooms, square_feet,
		elevator, laundry, doorman, live_in_super, dishwasher,
		latitude, longitude,
		vendor_payload_json, workflow_status,
		positive_tags_json, warning_tags_json,
		layout_space_rating, building_common_rating, street_noise_rating, value_after_seeing_rating,
		search_fit_score, location_fit, apartment_spec_fit,
		review_adjustment, final_decision_score
	) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
		"123 Test St", 3000, 2, 1, 800,
		"yes", "in_building", "unknown", "unknown", "no",
		40.7, -73.9,
		"", "new",
		"[]", "[]",
		0, 0, 0, 0,
		80, 30, 70,
		0, 0,
	)
	if err != nil {
		t.Fatalf("insert test row: %v", err)
	}

	got, err := store.GetApartment(t.Context(), 1)
	if err != nil {
		t.Fatalf("get apartment: %v", err)
	}
	assertNil(t, "VendorSuggestion (empty payload)", got.VendorSuggestion)
}

// ── Task 9: Pure helper function tests ──

func TestParseID(t *testing.T) {
	id, err := ParseID("42")
	if err != nil {
		t.Fatalf("ParseID(\"42\"): unexpected error: %v", err)
	}
	assertEqual(t, "ParseID(\"42\")", id, int64(42))

	_, err = ParseID("abc")
	if err == nil {
		t.Fatal("ParseID(\"abc\"): want error, got nil")
	}

	_, err = ParseID("")
	if err == nil {
		t.Fatal("ParseID(\"\"): want error, got nil")
	}
}

// ── Task 10: Verification ──

func TestClose(t *testing.T) {
	store := newTestStore(t)
	if err := store.Close(); err != nil {
		t.Fatalf("close: %v", err)
	}
}

// ── Async Refresh Polling Tests ──

func TestWALModeEnabled(t *testing.T) {
	store, path := newTestStoreWithPath(t)

	// Check journal mode via direct query
	row := store.db.QueryRowContext(t.Context(), `PRAGMA journal_mode`)
	var mode string
	if err := row.Scan(&mode); err != nil {
		t.Fatalf("query journal_mode: %v", err)
	}
	if mode != "wal" {
		t.Fatalf("expected journal_mode=wal, got %q", mode)
	}

	// Check busy_timeout
	row = store.db.QueryRowContext(t.Context(), `PRAGMA busy_timeout`)
	var timeout int
	if err := row.Scan(&timeout); err != nil {
		t.Fatalf("query busy_timeout: %v", err)
	}
	if timeout != 5000 {
		t.Fatalf("expected busy_timeout=5000, got %d", timeout)
	}

	// Verify file exists
	if _, statErr := os.Stat(path); statErr != nil {
		t.Fatalf("stat db path: %v", statErr)
	}
}

func TestColumnMigrationRefreshStatus(t *testing.T) {
	store := newTestStore(t)

	// Verify the column exists after Open
	rows, err := store.db.QueryContext(t.Context(), `select refresh_status from apartments limit 0`)
	if err != nil {
		t.Fatalf("select refresh_status: %v", err)
	}
	rows.Close()

	// Create an apartment and check default
	apt := seedMinimalApartment()
	id, err := store.CreateApartment(t.Context(), apt)
	if err != nil {
		t.Fatalf("create apartment: %v", err)
	}

	got, err := store.GetApartment(t.Context(), id)
	if err != nil {
		t.Fatalf("get apartment: %v", err)
	}
	if got.RefreshStatus != models.RefreshIdle {
		t.Fatalf("expected RefreshStatus=idle, got %q", got.RefreshStatus)
	}
}

func TestResetStalePending(t *testing.T) {
	store := newTestStore(t)

	// Insert an apartment with pending status directly
	_, err := store.db.ExecContext(t.Context(), `INSERT INTO apartments (
		address_input, rent, bedrooms, bathrooms, square_feet,
		elevator, laundry, doorman, live_in_super, dishwasher,
		latitude, longitude, workflow_status, refresh_status
	) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
		"Pending Apt", 3000, 2, 1, 800,
		"yes", "in_building", "unknown", "unknown", "no",
		40.7, -73.9, "new", "pending")
	if err != nil {
		t.Fatalf("insert pending apartment: %v", err)
	}

	// Reset should clear it
	if err := store.ResetStalePending(t.Context()); err != nil {
		t.Fatalf("ResetStalePending: %v", err)
	}

	// Verify it's now idle
	row := store.db.QueryRowContext(t.Context(), `select refresh_status from apartments where address_input = ?`, "Pending Apt")
	var status string
	if err := row.Scan(&status); err != nil {
		t.Fatalf("scan: %v", err)
	}
	if status != string(models.RefreshIdle) {
		t.Fatalf("expected status=idle after reset, got %q", status)
	}
}

func TestSetRefreshStatus(t *testing.T) {
	store := newTestStore(t)

	apt := seedMinimalApartment()
	id, err := store.CreateApartment(t.Context(), apt)
	if err != nil {
		t.Fatalf("create apartment: %v", err)
	}

	if err := store.SetRefreshStatus(t.Context(), id, models.RefreshPending); err != nil {
		t.Fatalf("SetRefreshStatus pending: %v", err)
	}

	got, err := store.GetApartment(t.Context(), id)
	if err != nil {
		t.Fatalf("get apartment: %v", err)
	}
	if got.RefreshStatus != models.RefreshPending {
		t.Fatalf("expected RefreshStatus=pending, got %q", got.RefreshStatus)
	}

	if err := store.SetRefreshStatus(t.Context(), id, models.RefreshCompleted); err != nil {
		t.Fatalf("SetRefreshStatus completed: %v", err)
	}

	got, err = store.GetApartment(t.Context(), id)
	if err != nil {
		t.Fatalf("get apartment: %v", err)
	}
	if got.RefreshStatus != models.RefreshCompleted {
		t.Fatalf("expected RefreshStatus=completed, got %q", got.RefreshStatus)
	}
}
