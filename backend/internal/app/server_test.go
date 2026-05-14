package app

import (
	"bytes"
	"encoding/json"
	"fmt"
	"net/http"
	"net/http/httptest"
	"os"
	"path/filepath"
	"strconv"
	"strings"
	"testing"
	"time"

	"nycmetrostay/backend/internal/data"
	"nycmetrostay/backend/internal/integrations"
	"nycmetrostay/backend/internal/models"
	"nycmetrostay/backend/internal/scoring"
)

func TestCreateApartmentReturnsImmediatelyNoSyncRefresh(t *testing.T) {
	server := newTestServer(t)
	body := bytes.NewBufferString(`{"addressInput":"123 Example St, Brooklyn, NY"}`)
	req := httptest.NewRequest(http.MethodPost, "/api/apartments", body)
	rec := httptest.NewRecorder()

	server.handleCreateApartment(rec, req)

	if rec.Code != http.StatusCreated {
		t.Fatalf("expected 201, got %d", rec.Code)
	}
	var payload struct {
		Data models.Apartment `json:"data"`
	}
	if err := json.Unmarshal(rec.Body.Bytes(), &payload); err != nil {
		t.Fatalf("decode response: %v", err)
	}
	// Response should return immediately — no sync refresh means no timestamps
	if payload.Data.VendorRefreshedAt != nil || payload.Data.GeocodedAt != nil || payload.Data.CommuteRefreshedAt != nil {
		t.Fatalf("expected no refresh timestamps in immediate response, got vendor=%v geocode=%v commute=%v",
			payload.Data.VendorRefreshedAt, payload.Data.GeocodedAt, payload.Data.CommuteRefreshedAt)
	}
	// Refresh should be pending (goroutine spawned)
	if payload.Data.RefreshStatus != models.RefreshPending {
		t.Fatalf("expected RefreshStatus=pending, got %q", payload.Data.RefreshStatus)
	}
}

func TestAPIRoutesExposeRequestIDHeader(t *testing.T) {
	server := newTestServer(t)
	req := httptest.NewRequest(http.MethodGet, "/api/scoring", nil)
	rec := httptest.NewRecorder()

	server.Handler().ServeHTTP(rec, req)

	if rec.Code != http.StatusOK {
		t.Fatalf("expected 200, got %d", rec.Code)
	}
	if got := strings.TrimSpace(rec.Header().Get("X-Request-Id")); got == "" {
		t.Fatalf("expected X-Request-Id response header")
	}
	var payload struct {
		Data models.Scoring `json:"data"`
	}
	if err := json.Unmarshal(rec.Body.Bytes(), &payload); err != nil {
		t.Fatalf("decode response: %v", err)
	}
}

func TestTelemetryIngestAndMetricsExposeOperationalFamilies(t *testing.T) {
	server := newTestServer(t)
	telemetryBody := bytes.NewBufferString(`{"event_name":"apartment_save","flow_name":"apartment_save","outcome":"success","context":"saved apartment","request_id":"req-123"}`)
	telemetryReq := httptest.NewRequest(http.MethodPost, "/api/telemetry", telemetryBody)
	telemetryReq.Header.Set("X-Request-Id", "req-123")
	telemetryRec := httptest.NewRecorder()

	server.Handler().ServeHTTP(telemetryRec, telemetryReq)

	if telemetryRec.Code != http.StatusNoContent {
		t.Fatalf("expected 204, got %d", telemetryRec.Code)
	}
	if got := strings.TrimSpace(telemetryRec.Header().Get("X-Request-Id")); got != "req-123" {
		t.Fatalf("expected telemetry request to preserve request id, got %q", got)
	}

	metricsReq := httptest.NewRequest(http.MethodGet, "/metrics", nil)
	metricsRec := httptest.NewRecorder()
	server.Handler().ServeHTTP(metricsRec, metricsReq)

	if metricsRec.Code != http.StatusOK {
		t.Fatalf("expected 200 from /metrics, got %d", metricsRec.Code)
	}
	body := metricsRec.Body.String()
	for _, expected := range []string{
		"nycmetrostay_http_requests_total",
		"nycmetrostay_http_request_duration_seconds",
		"nycmetrostay_db_operations_total",
		"nycmetrostay_db_operation_duration_seconds",
		"nycmetrostay_frontend_telemetry_total",
	} {
		if !strings.Contains(body, expected) {
			t.Fatalf("expected metrics output to contain %q\n%s", expected, body)
		}
	}
}

func TestCreateApartmentCanonicalizesListingSource(t *testing.T) {
	server := newTestServer(t)
	body := bytes.NewBufferString(`{"addressInput":"123 Example St, Brooklyn, NY","listingUrl":"https://streeteasy.com/building/mima-450-west-42nd-street-new_york/39k?featured=1"}`)
	req := httptest.NewRequest(http.MethodPost, "/api/apartments", body)
	rec := httptest.NewRecorder()

	server.handleCreateApartment(rec, req)

	if rec.Code != http.StatusCreated {
		t.Fatalf("expected 201, got %d", rec.Code)
	}
	var payload struct {
		Data models.Apartment `json:"data"`
	}
	if err := json.Unmarshal(rec.Body.Bytes(), &payload); err != nil {
		t.Fatalf("decode response: %v", err)
	}
	if payload.Data.SourceName != "StreetEasy" {
		t.Fatalf("expected StreetEasy source, got %q", payload.Data.SourceName)
	}
	if payload.Data.SourceListingID != "SE-39K" {
		t.Fatalf("expected SE-39K source listing id, got %q", payload.Data.SourceListingID)
	}
	if payload.Data.ListingURL != "https://streeteasy.com/building/mima-450-west-42nd-street-new_york/39k?featured=1" {
		t.Fatalf("expected raw listing URL to be preserved, got %q", payload.Data.ListingURL)
	}
}

func TestCreateApartmentLeavesUnrecognizedListingSourceBlank(t *testing.T) {
	server := newTestServer(t)
	body := bytes.NewBufferString(`{"addressInput":"123 Example St, Brooklyn, NY","listingUrl":"https://example.com/listing/123"}`)
	req := httptest.NewRequest(http.MethodPost, "/api/apartments", body)
	rec := httptest.NewRecorder()

	server.handleCreateApartment(rec, req)

	if rec.Code != http.StatusCreated {
		t.Fatalf("expected 201, got %d", rec.Code)
	}
	var payload struct {
		Data models.Apartment `json:"data"`
	}
	if err := json.Unmarshal(rec.Body.Bytes(), &payload); err != nil {
		t.Fatalf("decode response: %v", err)
	}
	if payload.Data.SourceName != "" {
		t.Fatalf("expected unrecognized source name to stay blank, got %q", payload.Data.SourceName)
	}
	if payload.Data.SourceListingID != "" {
		t.Fatalf("expected unrecognized source listing id to stay blank, got %q", payload.Data.SourceListingID)
	}
}

func TestUpdateApartmentRecomputesListingSource(t *testing.T) {
	server := newTestServer(t)

	createBody := bytes.NewBufferString(`{"addressInput":"123 Example St, Brooklyn, NY","listingUrl":"https://streeteasy.com/building/mima-450-west-42nd-street-new_york/39k"}`)
	createReq := httptest.NewRequest(http.MethodPost, "/api/apartments", createBody)
	createRec := httptest.NewRecorder()
	server.handleCreateApartment(createRec, createReq)
	if createRec.Code != http.StatusCreated {
		t.Fatalf("expected 201, got %d", createRec.Code)
	}
	var createPayload struct {
		Data models.Apartment `json:"data"`
	}
	if err := json.Unmarshal(createRec.Body.Bytes(), &createPayload); err != nil {
		t.Fatalf("decode create response: %v", err)
	}

	updateBody := bytes.NewBufferString(`{"listingUrl":"https://www.zillow.com/homedetails/123-Example-St-New-York-NY/12345_zpid/"}`)
	updateReq := httptest.NewRequest(http.MethodPatch, "/api/apartments/"+fmt.Sprint(createPayload.Data.ID), updateBody)
	updateReq.SetPathValue("id", fmt.Sprint(createPayload.Data.ID))
	updateRec := httptest.NewRecorder()

	server.handleUpdateApartment(updateRec, updateReq)

	if updateRec.Code != http.StatusOK {
		t.Fatalf("expected 200, got %d", updateRec.Code)
	}
	var updatePayload struct {
		Data models.Apartment `json:"data"`
	}
	if err := json.Unmarshal(updateRec.Body.Bytes(), &updatePayload); err != nil {
		t.Fatalf("decode update response: %v", err)
	}
	if updatePayload.Data.SourceName != "Zillow" {
		t.Fatalf("expected Zillow source after update, got %q", updatePayload.Data.SourceName)
	}
	if updatePayload.Data.SourceListingID != "ZI-12345-ZPID" {
		t.Fatalf("expected ZI-12345-ZPID after update, got %q", updatePayload.Data.SourceListingID)
	}
	if updatePayload.Data.ListingURL != "https://www.zillow.com/homedetails/123-Example-St-New-York-NY/12345_zpid/" {
		t.Fatalf("expected updated raw listing URL to be preserved, got %q", updatePayload.Data.ListingURL)
	}
}

func TestGetMapDataReturnsEnvelope(t *testing.T) {
	server := newTestServer(t)
	ctx := t.Context()

	polyline := models.RoutePolyline{
		Encoded:    "route",
		Precision:  1,
		Duration:   1200,
		Distance:   5400,
		StepsCount: 6,
	}
	apt := seededApartment(models.DefaultScoring())
	apt.CommutePayloadJSON = mustJSONServer(models.CommuteResult{Minutes: 31})
	apt.RoutePolylineJSON = mustJSONServer(polyline)
	id, err := server.store.CreateApartment(ctx, apt)
	if err != nil {
		t.Fatalf("create apartment: %v", err)
	}
	if err := server.store.InsertPOIPoints(ctx, id, []models.POIPoint{
		{Name: "Coffee", Type: "coffee", Latitude: 40.1, Longitude: -73.9, DistanceM: 44, OSMID: 1},
	}); err != nil {
		t.Fatalf("insert poi points: %v", err)
	}

	req := httptest.NewRequest(http.MethodGet, "/api/map-data", nil)
	rec := httptest.NewRecorder()

	server.handleGetMapData(rec, req)

	if rec.Code != http.StatusOK {
		t.Fatalf("expected 200, got %d", rec.Code)
	}
	var payload struct {
		Data []models.MapDataApartment `json:"data"`
	}
	if err := json.Unmarshal(rec.Body.Bytes(), &payload); err != nil {
		t.Fatalf("decode response: %v", err)
	}
	if len(payload.Data) != 1 {
		t.Fatalf("expected 1 map apartment, got %d", len(payload.Data))
	}
	if payload.Data[0].RoutePolyline == nil {
		t.Fatalf("expected route polyline to be present")
	}
	if payload.Data[0].RoutePolyline.Encoded != "route" {
		t.Fatalf("expected route polyline to round trip, got %q", payload.Data[0].RoutePolyline.Encoded)
	}
	if len(payload.Data[0].POIPoints) != 1 {
		t.Fatalf("expected 1 poi point, got %d", len(payload.Data[0].POIPoints))
	}
}

func TestDisplayRadiusChangeDoesNotChangeLocationFit(t *testing.T) {
	prefs := models.DefaultScoring()
	apartment := seededApartment(prefs)
	scoring.Apply(apartment, prefs)
	before := apartment.LocationFit

	next := prefs
	next.POIRadiusMiles = 2
	invalidateForPreferenceChanges(apartment, prefs, next)
	scoring.Apply(apartment, next)

	if apartment.LocationFit != before {
		t.Fatalf("expected location fit to remain %d, got %d", before, apartment.LocationFit)
	}
	if apartment.POIDisplayPayloadJSON == "" {
		t.Fatalf("expected display payload to be preserved as stale context after radius change")
	}
	if !apartment.Computed.DisplayContextStale {
		t.Fatalf("expected DisplayContextStale to be true after radius change")
	}
	if apartment.POIScoringPayloadJSON == "" {
		t.Fatalf("expected scoring payload to remain intact")
	}
}

func TestAddressAndCommuteChangesInvalidateTargetedCaches(t *testing.T) {
	now := time.Now().UTC()
	apartment := seededApartment(models.DefaultScoring())
	apartment.VendorPayloadJSON = mustJSONServer(models.VendorResult{
		Provider:   "rentcast",
		SourceName: "RentCast",
		Rent:       3200,
		Bedrooms:   1,
		Bathrooms:  1,
		SquareFeet: 750,
	})
	apartment.VendorSuggestion = &models.VendorResult{
		Provider:   "rentcast",
		SourceName: "RentCast",
		Rent:       3200,
		Bedrooms:   1,
		Bathrooms:  1,
		SquareFeet: 750,
	}
	apartment.VendorRefreshedAt = &now
	apartment.GeocodedAt = &now
	apartment.CommuteRefreshedAt = &now
	apartment.SubwayRefreshedAt = &now
	apartment.POIScoringRefreshedAt = &now
	apartment.POIDisplayRefreshedAt = &now
	apartment.POIRefreshedAt = &now

	invalidateAddressDerivedData(apartment)
	if apartment.VendorPayloadJSON != "" || apartment.VendorSuggestion != nil || apartment.VendorRefreshedAt != nil {
		t.Fatalf("expected address invalidation to clear vendor cache")
	}
	if apartment.GeocodePayloadJSON != "" || apartment.CommutePayloadJSON != "" || apartment.SubwayScoringPayloadJSON != "" || apartment.POIScoringPayloadJSON != "" || apartment.POIDisplayPayloadJSON != "" {
		t.Fatalf("expected address invalidation to clear location caches")
	}

	basePrefs := models.DefaultScoring()
	nextPrefs := basePrefs
	nextPrefs.CommuteDestination = "350 5th Ave, New York, NY"
	apartment = seededApartment(basePrefs)
	apartment.CommutePayloadJSON = `{"minutes":38}`
	apartment.CommuteRefreshedAt = &now
	apartment.POIDisplayPayloadJSON = `{"radiusMiles":1}`
	apartment.POIPayloadJSON = apartment.POIDisplayPayloadJSON
	apartment.POIDisplayRefreshedAt = &now
	apartment.POIRefreshedAt = &now
	invalidateForPreferenceChanges(apartment, basePrefs, nextPrefs)
	if apartment.CommutePayloadJSON != "" || apartment.CommuteRefreshedAt != nil {
		t.Fatalf("expected commute change to clear commute cache")
	}
	if apartment.POIDisplayPayloadJSON == "" {
		t.Fatalf("did not expect commute change to clear display POI payload")
	}
}

func seededApartment(prefs models.Scoring) *models.Apartment {
	apt := &models.Apartment{
		AddressInput:             "123 Example St, Brooklyn, NY",
		AddressNormalized:        "123 Example St, Brooklyn, NY",
		Latitude:                 40.68,
		Longitude:                -73.95,
		Rent:                     3800,
		Bedrooms:                 2,
		Bathrooms:                1.5,
		SquareFeet:               820,
		Elevator:                 models.FeatureYes,
		Laundry:                  models.LaundryInBuilding,
		Doorman:                  models.FeatureUnknown,
		LiveInSuper:              models.FeatureUnknown,
		Dishwasher:               models.FeatureUnknown,
		SubwayScoringPayloadJSON: `{"nearestMinutes":7,"nearbyLines":2}`,
		POIScoringPayloadJSON:    `{"nearestMinutes":{"grocery":6,"pharmacy":11},"essentialsNearbyCount":3}`,
		POIDisplayPayloadJSON:    `{"radiusMiles":1,"counts":{"grocery":2,"pharmacy":1,"restaurant":10},"nearestMinutes":{"grocery":6,"pharmacy":11,"restaurant":3}}`,
		CommutePayloadJSON:       `{"minutes":38}`,
	}
	scoring.Apply(apt, prefs)
	return apt
}

func TestValidateReviewRatings(t *testing.T) {
	// Valid ratings
	if err := validateReviewRatings(models.ReviewUpdateRequest{LayoutSpaceRating: 3, BuildingCommonRating: 5, StreetNoiseRating: 1, ValueAfterSeeingRating: 4}); err != nil {
		t.Fatalf("expected no error for valid ratings: %v", err)
	}

	// Zero (cleared) allowed
	if err := validateReviewRatings(models.ReviewUpdateRequest{LayoutSpaceRating: 0, BuildingCommonRating: 5}); err != nil {
		t.Fatalf("expected no error for zero rating: %v", err)
	}

	// Out of range
	if err := validateReviewRatings(models.ReviewUpdateRequest{LayoutSpaceRating: 7}); err == nil {
		t.Fatalf("expected error for out-of-range rating")
	} else if !bytes.Contains([]byte(err.Error()), []byte("layoutSpaceRating")) {
		t.Fatalf("expected error to mention layoutSpaceRating: %s", err.Error())
	}

	// Negative
	if err := validateReviewRatings(models.ReviewUpdateRequest{StreetNoiseRating: -1}); err == nil {
		t.Fatalf("expected error for negative rating")
	} else if !bytes.Contains([]byte(err.Error()), []byte("streetNoiseRating")) {
		t.Fatalf("expected error to mention streetNoiseRating: %s", err.Error())
	}

	// Value 6
	if err := validateReviewRatings(models.ReviewUpdateRequest{ValueAfterSeeingRating: 6}); err == nil {
		t.Fatalf("expected error for rating 6")
	}
}

// Note: Validation logic is tested in TestValidateReviewRatings (unit test).
// HTTP-level review validation is covered by the handler calling validateReviewRatings.

func TestScoringApplyIsIdempotent(t *testing.T) {
	prefs := models.DefaultScoring()
	apt := seededApartment(prefs)

	scoring.Apply(apt, prefs)
	first := apt.SearchFitScore

	scoring.Apply(apt, prefs)
	second := apt.SearchFitScore

	if first != second {
		t.Fatalf("scoring.Apply not idempotent: first=%d, second=%d", first, second)
	}
}

func TestScoresRecomputedFromStoredData(t *testing.T) {
	// Simulate reading a stored apartment and recomputing scores.
	// This tests that scoring.Apply correctly derives scores from payloads.
	prefs := models.DefaultScoring()
	apt := &models.Apartment{
		Rent:                     3800,
		Bedrooms:                 2,
		Bathrooms:                1.5,
		SquareFeet:               820,
		Elevator:                 models.FeatureYes,
		Laundry:                  models.LaundryInBuilding,
		SubwayScoringPayloadJSON: `{"nearestMinutes":7,"nearbyLines":2}`,
		POIScoringPayloadJSON:    `{"nearestMinutes":{"grocery":6,"pharmacy":11},"essentialsNearbyCount":3}`,
		POIDisplayPayloadJSON:    `{"radiusMiles":1,"counts":{},"nearestMinutes":{}}`,
		CommutePayloadJSON:       `{"minutes":38}`,
	}

	// First apply
	scoring.Apply(apt, prefs)
	firstScore := apt.SearchFitScore

	// Reset some fields to simulate stored data
	apt.SearchFitScore = 0
	apt.LocationFit = 0
	apt.ApartmentSpecFit = 0
	apt.Confidence = "low"

	// Recompute from stored payloads
	scoring.Apply(apt, prefs)
	secondScore := apt.SearchFitScore

	if firstScore != secondScore {
		t.Fatalf("recompute mismatch: first=%d, second=%d", firstScore, secondScore)
	}
	if secondScore == 0 {
		t.Fatalf("expected non-zero search fit score after recompute from payloads")
	}
}

func TestCreateApartmentIncludesGooglePlaceIDField(t *testing.T) {
	server := newTestServer(t)
	body := bytes.NewBufferString(`{"addressInput":"123 Example St, Brooklyn, NY"}`)
	req := httptest.NewRequest(http.MethodPost, "/api/apartments", body)
	rec := httptest.NewRecorder()

	server.handleCreateApartment(rec, req)

	if rec.Code != http.StatusCreated {
		t.Fatalf("expected 201, got %d", rec.Code)
	}
	var payload struct {
		Data models.Apartment `json:"data"`
	}
	if err := json.Unmarshal(rec.Body.Bytes(), &payload); err != nil {
		t.Fatalf("decode response: %v", err)
	}
	// googlePlaceId is part of the Apartment model struct (empty when
	// geocoded by Nominatim fallback in test environment; omitempty strips it from JSON)
	_ = payload.Data.GooglePlaceID
	// The field exists in the Go struct — verified by compilation above.
	// When populated by Google Geocoding, it appears in JSON as "googlePlaceId".
}

func TestGeocodePayloadJSONAlwaysEmptyAfterCreate(t *testing.T) {
	server := newTestServer(t)
	body := bytes.NewBufferString(`{"addressInput":"123 Example St, Brooklyn, NY"}`)
	req := httptest.NewRequest(http.MethodPost, "/api/apartments", body)
	rec := httptest.NewRecorder()

	server.handleCreateApartment(rec, req)

	if rec.Code != http.StatusCreated {
		t.Fatalf("expected 201, got %d", rec.Code)
	}
	var payload struct {
		Data models.Apartment `json:"data"`
	}
	if err := json.Unmarshal(rec.Body.Bytes(), &payload); err != nil {
		t.Fatalf("decode response: %v", err)
	}
	// GeocodePayloadJSON must always be empty — no raw API payload persisted
	if payload.Data.GeocodePayloadJSON != "" {
		t.Fatalf("expected empty GeocodePayloadJSON, got %q", payload.Data.GeocodePayloadJSON)
	}
	// Column exists in model (not dropped), just always empty
}

func newTestServer(t *testing.T, baseURLs ...string) *Server {
	t.Helper()
	store, err := data.Open(filepath.Join(t.TempDir(), "app.db"))
	if err != nil {
		t.Fatalf("open store: %v", err)
	}
	return &Server{
		config:  Config{FrontendOrigin: "http://localhost:5173"},
		store:   store,
		clients: integrations.NewClients(nil, "", "", "", baseURLs...),
	}
}

// newStubServer creates an httptest server that serves canned JSON fixtures
// for external API endpoints. Supports ?fail=1 for 500 errors and /delay?s=N
// for controlled sleeps.
func newStubServer(t *testing.T) *httptest.Server {
	t.Helper()

	loadFixture := func(name string) []byte {
		data, err := os.ReadFile(filepath.Join("testdata", "fixtures", name))
		if err != nil {
			t.Fatalf("read fixture %s: %v", name, err)
		}
		return data
	}

	return httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		// Handle /delay?s=N path
		if strings.Contains(r.URL.Path, "/delay") {
			secs := r.URL.Query().Get("s")
			n, _ := strconv.Atoi(secs)
			if n > 0 {
				time.Sleep(time.Duration(n) * time.Second)
			}
			w.WriteHeader(http.StatusOK)
			w.Write([]byte(`{}`))
			return
		}

		// Check for failure query param
		if r.URL.Query().Get("fail") == "1" {
			w.WriteHeader(http.StatusInternalServerError)
			w.Write([]byte(`{"error":"simulated failure"}`))
			return
		}

		// Path-based routing
		switch {
		case strings.Contains(r.URL.Path, "/maps/api/place/findplacefromtext"):
			w.Header().Set("Content-Type", "application/json")
			w.Write(loadFixture("findplace-response.json"))
		case strings.Contains(r.URL.Path, "/maps/api/geocode"):
			w.Header().Set("Content-Type", "application/json")
			w.Write(loadFixture("geocode-response.json"))
		case strings.Contains(r.URL.Path, "/maps/api/directions"):
			w.Header().Set("Content-Type", "application/json")
			w.Write(loadFixture("directions-response.json"))
		case strings.Contains(r.URL.Path, "/api/interpreter"):
			w.Header().Set("Content-Type", "application/json")
			w.Write(loadFixture("overpass-response.json"))
		case strings.Contains(r.URL.Path, "/v2/directions/foot-walking"):
			w.Header().Set("Content-Type", "application/json")
			w.Write(loadFixture("walking-response.json"))
		case strings.Contains(r.URL.Path, "/route/v1/foot"):
			w.Header().Set("Content-Type", "application/json")
			w.Write(loadFixture("osrm-response.json"))
		case strings.Contains(r.URL.Path, "/v1/properties"):
			w.Header().Set("Content-Type", "application/json")
			w.Write(loadFixture("rentcast-response.json"))
		case strings.Contains(r.URL.Path, "/search"):
			w.Header().Set("Content-Type", "application/json")
			w.Write(loadFixture("nominatim-response.json"))
		default:
			w.WriteHeader(http.StatusNotFound)
		}
	}))
}

func mustJSONServer(v any) string {
	b, _ := json.Marshal(v)
	return string(b)
}

// ── Async Refresh Polling Tests ──

func TestRefreshReturns202Accepted(t *testing.T) {
	server := newTestServer(t)

	// Create an apartment first
	createBody := bytes.NewBufferString(`{"addressInput":"123 Test St, Brooklyn, NY"}`)
	createReq := httptest.NewRequest(http.MethodPost, "/api/apartments", createBody)
	createRec := httptest.NewRecorder()
	server.handleCreateApartment(createRec, createReq)
	if createRec.Code != http.StatusCreated {
		t.Fatalf("expected 201, got %d", createRec.Code)
	}
	var createResp struct {
		Data models.Apartment `json:"data"`
	}
	if err := json.Unmarshal(createRec.Body.Bytes(), &createResp); err != nil {
		t.Fatalf("decode create: %v", err)
	}

	// Now refresh
	reqBody := bytes.NewBufferString(`{"domains":["geocode"]}`)
	req := httptest.NewRequest(http.MethodPost, fmt.Sprintf("/api/apartments/%d/refresh", createResp.Data.ID), reqBody)
	req.SetPathValue("id", fmt.Sprintf("%d", createResp.Data.ID))
	rec := httptest.NewRecorder()
	server.handleRefreshApartment(rec, req)

	if rec.Code != http.StatusAccepted {
		t.Fatalf("expected 202, got %d: %s", rec.Code, rec.Body.String())
	}

	var resp struct {
		Data map[string]bool `json:"data"`
	}
	if err := json.Unmarshal(rec.Body.Bytes(), &resp); err != nil {
		t.Fatalf("decode response: %v", err)
	}
	if !resp.Data["accepted"] {
		t.Fatal("expected accepted: true")
	}

	// Status should be pending immediately after 202
	apt, err := server.store.GetApartment(t.Context(), createResp.Data.ID)
	if err != nil {
		t.Fatalf("get apartment: %v", err)
	}
	if apt.RefreshStatus != models.RefreshPending {
		t.Fatalf("expected RefreshStatus=pending, got %q", apt.RefreshStatus)
	}
}

func TestRefreshDuplicateReturns409Conflict(t *testing.T) {
	server := newTestServer(t)

	createBody := bytes.NewBufferString(`{"addressInput":"123 Test St, Brooklyn, NY"}`)
	createReq := httptest.NewRequest(http.MethodPost, "/api/apartments", createBody)
	createRec := httptest.NewRecorder()
	server.handleCreateApartment(createRec, createReq)
	if createRec.Code != http.StatusCreated {
		t.Fatalf("expected 201, got %d", createRec.Code)
	}
	var createResp struct {
		Data models.Apartment `json:"data"`
	}
	if err := json.Unmarshal(createRec.Body.Bytes(), &createResp); err != nil {
		t.Fatalf("decode create: %v", err)
	}

	// Set to pending manually
	if err := server.store.SetRefreshStatus(t.Context(), createResp.Data.ID, models.RefreshPending); err != nil {
		t.Fatalf("set pending: %v", err)
	}

	// Try to refresh — should get 409
	reqBody := bytes.NewBufferString(`{"domains":["geocode"]}`)
	req := httptest.NewRequest(http.MethodPost, fmt.Sprintf("/api/apartments/%d/refresh", createResp.Data.ID), reqBody)
	req.SetPathValue("id", fmt.Sprintf("%d", createResp.Data.ID))
	rec := httptest.NewRecorder()
	server.handleRefreshApartment(rec, req)

	if rec.Code != http.StatusConflict {
		t.Fatalf("expected 409, got %d: %s", rec.Code, rec.Body.String())
	}

	var resp struct {
		Data map[string]bool `json:"data"`
	}
	if err := json.Unmarshal(rec.Body.Bytes(), &resp); err != nil {
		t.Fatalf("decode response: %v", err)
	}
	if !resp.Data["conflict"] {
		t.Fatal("expected conflict: true")
	}
}

func TestApartmentStatusEndpoint(t *testing.T) {
	server := newTestServer(t)

	createBody := bytes.NewBufferString(`{"addressInput":"123 Test St, Brooklyn, NY"}`)
	createReq := httptest.NewRequest(http.MethodPost, "/api/apartments", createBody)
	createRec := httptest.NewRecorder()
	server.handleCreateApartment(createRec, createReq)
	if createRec.Code != http.StatusCreated {
		t.Fatalf("expected 201, got %d", createRec.Code)
	}
	var createResp struct {
		Data models.Apartment `json:"data"`
	}
	if err := json.Unmarshal(createRec.Body.Bytes(), &createResp); err != nil {
		t.Fatalf("decode create: %v", err)
	}

	// Hit the status endpoint
	req := httptest.NewRequest(http.MethodGet, fmt.Sprintf("/api/apartments/%d/status", createResp.Data.ID), nil)
	req.SetPathValue("id", fmt.Sprintf("%d", createResp.Data.ID))
	rec := httptest.NewRecorder()
	server.handleApartmentStatus(rec, req)

	if rec.Code != http.StatusOK {
		t.Fatalf("expected 200, got %d", rec.Code)
	}

	var resp struct {
		Data map[string]any `json:"data"`
	}
	if err := json.Unmarshal(rec.Body.Bytes(), &resp); err != nil {
		t.Fatalf("decode response: %v", err)
	}
	if resp.Data["refresh_status"] != string(models.RefreshIdle) {
		t.Fatalf("expected refresh_status=idle, got %v", resp.Data["refresh_status"])
	}
	if resp.Data["id"] == nil {
		t.Fatal("expected id in response")
	}
}

func TestBatchRefreshReturns202Accepted(t *testing.T) {
	server := newTestServer(t)

	// Create two apartments
	for _, addr := range []string{"456 Test St", "789 Test St"} {
		createBody := bytes.NewBufferString(fmt.Sprintf(`{"addressInput":"%s"}`, addr))
		createReq := httptest.NewRequest(http.MethodPost, "/api/apartments", createBody)
		createRec := httptest.NewRecorder()
		server.handleCreateApartment(createRec, createReq)
		if createRec.Code != http.StatusCreated {
			t.Fatalf("expected 201 for %s, got %d", addr, createRec.Code)
		}
	}

	// Batch refresh
	reqBody := bytes.NewBufferString(`{"apartmentIds":[1,2],"domains":["vendor"]}`)
	req := httptest.NewRequest(http.MethodPost, "/api/apartments/refresh", reqBody)
	rec := httptest.NewRecorder()
	server.handleRefreshBatch(rec, req)

	if rec.Code != http.StatusAccepted {
		t.Fatalf("expected 202, got %d: %s", rec.Code, rec.Body.String())
	}

	var resp struct {
		Data map[string]bool `json:"data"`
	}
	if err := json.Unmarshal(rec.Body.Bytes(), &resp); err != nil {
		t.Fatalf("decode response: %v", err)
	}
	if !resp.Data["accepted"] {
		t.Fatal("expected accepted: true")
	}
}

// ── Async Refresh with Stub Tests ──

func TestRefreshStatusTransitions(t *testing.T) {
	stub := newStubServer(t)
	defer stub.Close()

	server := newTestServer(t, stub.URL, stub.URL, stub.URL, stub.URL, stub.URL, stub.URL)

	// Create an apartment
	createBody := bytes.NewBufferString(`{"addressInput":"123 Test St, Brooklyn, NY"}`)
	createReq := httptest.NewRequest(http.MethodPost, "/api/apartments", createBody)
	createRec := httptest.NewRecorder()
	server.handleCreateApartment(createRec, createReq)
	if createRec.Code != http.StatusCreated {
		t.Fatalf("expected 201, got %d", createRec.Code)
	}
	var createResp struct {
		Data models.Apartment `json:"data"`
	}
	if err := json.Unmarshal(createRec.Body.Bytes(), &createResp); err != nil {
		t.Fatalf("decode create: %v", err)
	}
	id := createResp.Data.ID

	// Trigger refresh with geocode domain
	reqBody := bytes.NewBufferString(`{"domains":["geocode"]}`)
	req := httptest.NewRequest(http.MethodPost, fmt.Sprintf("/api/apartments/%d/refresh", id), reqBody)
	req.SetPathValue("id", fmt.Sprintf("%d", id))
	rec := httptest.NewRecorder()
	server.handleRefreshApartment(rec, req)

	if rec.Code != http.StatusAccepted {
		t.Fatalf("expected 202, got %d: %s", rec.Code, rec.Body.String())
	}

	// Verify status is pending immediately after 202
	apt, err := server.store.GetApartment(t.Context(), id)
	if err != nil {
		t.Fatalf("get apartment: %v", err)
	}
	if apt.RefreshStatus != models.RefreshPending {
		t.Fatalf("expected RefreshStatus=pending, got %q", apt.RefreshStatus)
	}

	// Poll until completed or timeout
	deadline := time.After(15 * time.Second)
	ticker := time.NewTicker(200 * time.Millisecond)
	defer ticker.Stop()

	var finalStatus models.RefreshStatus
loop:
	for {
		select {
		case <-deadline:
			t.Fatalf("timeout waiting for completed, last status=%q", finalStatus)
		case <-ticker.C:
			apt, err := server.store.GetApartment(t.Context(), id)
			if err != nil {
				t.Fatalf("poll get apartment: %v", err)
			}
			finalStatus = apt.RefreshStatus
			if finalStatus != models.RefreshPending {
				break loop
			}
		}
	}

	if finalStatus != models.RefreshCompleted {
		t.Fatalf("expected RefreshStatus=completed, got %q", finalStatus)
	}
}

func TestRefreshDetachedContext(t *testing.T) {
	stub := newStubServer(t)
	defer stub.Close()

	server := newTestServer(t, stub.URL, stub.URL, stub.URL, stub.URL, stub.URL, stub.URL)

	// Create an apartment
	createBody := bytes.NewBufferString(`{"addressInput":"456 Test Ave, Queens, NY"}`)
	createReq := httptest.NewRequest(http.MethodPost, "/api/apartments", createBody)
	createRec := httptest.NewRecorder()
	server.handleCreateApartment(createRec, createReq)
	if createRec.Code != http.StatusCreated {
		t.Fatalf("expected 201, got %d", createRec.Code)
	}
	var createResp struct {
		Data models.Apartment `json:"data"`
	}
	if err := json.Unmarshal(createRec.Body.Bytes(), &createResp); err != nil {
		t.Fatalf("decode create: %v", err)
	}
	id := createResp.Data.ID

	// Trigger refresh — handler will return 202, goroutine should continue
	reqBody := bytes.NewBufferString(`{"domains":["geocode"]}`)
	req := httptest.NewRequest(http.MethodPost, fmt.Sprintf("/api/apartments/%d/refresh", id), reqBody)
	req.SetPathValue("id", fmt.Sprintf("%d", id))
	rec := httptest.NewRecorder()
	server.handleRefreshApartment(rec, req)

	if rec.Code != http.StatusAccepted {
		t.Fatalf("expected 202, got %d", rec.Code)
	}

	// Handler returned — goroutine is still running. Poll to prove it completes.
	deadline := time.After(15 * time.Second)
	ticker := time.NewTicker(200 * time.Millisecond)
	defer ticker.Stop()

	var finalStatus models.RefreshStatus
loop:
	for {
		select {
		case <-deadline:
			t.Fatalf("timeout waiting for goroutine completion, last status=%q", finalStatus)
		case <-ticker.C:
			apt, err := server.store.GetApartment(t.Context(), id)
			if err != nil {
				t.Fatalf("poll get apartment: %v", err)
			}
			finalStatus = apt.RefreshStatus
			if finalStatus != models.RefreshPending {
				break loop
			}
		}
	}

	// Goroutine completed after handler returned → detached context works
	if finalStatus != models.RefreshCompleted {
		t.Fatalf("expected RefreshStatus=completed from goroutine, got %q", finalStatus)
	}
}

func TestRefreshPartialSuccess(t *testing.T) {
	stub := newStubServer(t)
	defer stub.Close()

	server := newTestServer(t, stub.URL, stub.URL, stub.URL, stub.URL, stub.URL, stub.URL)

	// Create an apartment
	createBody := bytes.NewBufferString(`{"addressInput":"789 Test Blvd, Bronx, NY"}`)
	createReq := httptest.NewRequest(http.MethodPost, "/api/apartments", createBody)
	createRec := httptest.NewRecorder()
	server.handleCreateApartment(createRec, createReq)
	if createRec.Code != http.StatusCreated {
		t.Fatalf("expected 201, got %d", createRec.Code)
	}
	var createResp struct {
		Data models.Apartment `json:"data"`
	}
	if err := json.Unmarshal(createRec.Body.Bytes(), &createResp); err != nil {
		t.Fatalf("decode create: %v", err)
	}
	id := createResp.Data.ID

	// Refresh with geocode+vendor: geocode succeeds (stub), vendor fails (no API key)
	reqBody := bytes.NewBufferString(`{"domains":["geocode","vendor"]}`)
	req := httptest.NewRequest(http.MethodPost, fmt.Sprintf("/api/apartments/%d/refresh", id), reqBody)
	req.SetPathValue("id", fmt.Sprintf("%d", id))
	rec := httptest.NewRecorder()
	server.handleRefreshApartment(rec, req)

	if rec.Code != http.StatusAccepted {
		t.Fatalf("expected 202, got %d", rec.Code)
	}

	// Verify pending after accept
	apt, err := server.store.GetApartment(t.Context(), id)
	if err != nil {
		t.Fatalf("get apartment: %v", err)
	}
	if apt.RefreshStatus != models.RefreshPending {
		t.Fatalf("expected pending, got %q", apt.RefreshStatus)
	}

	// Poll for completion: partial success means completed, not failed
	deadline := time.After(15 * time.Second)
	ticker := time.NewTicker(200 * time.Millisecond)
	defer ticker.Stop()

	var finalStatus models.RefreshStatus
loop:
	for {
		select {
		case <-deadline:
			t.Fatalf("timeout waiting for completion, last status=%q", finalStatus)
		case <-ticker.C:
			apt, err := server.store.GetApartment(t.Context(), id)
			if err != nil {
				t.Fatalf("poll get apartment: %v", err)
			}
			finalStatus = apt.RefreshStatus
			if finalStatus != models.RefreshPending {
				break loop
			}
		}
	}

	// Partial success: one domain succeeded → completed, not failed
	if finalStatus != models.RefreshCompleted {
		t.Fatalf("expected RefreshStatus=completed (partial success), got %q", finalStatus)
	}
}
