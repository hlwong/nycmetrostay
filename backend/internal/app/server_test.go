package app

import (
	"bytes"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"path/filepath"
	"testing"
	"time"

	"nycmetrostay/backend/internal/data"
	"nycmetrostay/backend/internal/integrations"
	"nycmetrostay/backend/internal/models"
	"nycmetrostay/backend/internal/scoring"
)

func TestCreateApartmentDoesNotAutoRefresh(t *testing.T) {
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
	if payload.Data.VendorRefreshedAt != nil || payload.Data.GeocodedAt != nil || payload.Data.CommuteRefreshedAt != nil {
		t.Fatalf("expected no automatic refresh timestamps on create")
	}
}

func TestDisplayRadiusChangeDoesNotChangeLocationFit(t *testing.T) {
	prefs := models.DefaultPreferences()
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
	apartment := seededApartment(models.DefaultPreferences())
	apartment.GeocodedAt = &now
	apartment.CommuteRefreshedAt = &now
	apartment.SubwayRefreshedAt = &now
	apartment.POIScoringRefreshedAt = &now
	apartment.POIDisplayRefreshedAt = &now
	apartment.POIRefreshedAt = &now

	invalidateAddressDerivedData(apartment)
	if apartment.GeocodePayloadJSON != "" || apartment.CommutePayloadJSON != "" || apartment.SubwayScoringPayloadJSON != "" || apartment.POIScoringPayloadJSON != "" || apartment.POIDisplayPayloadJSON != "" {
		t.Fatalf("expected address invalidation to clear location caches")
	}

	basePrefs := models.DefaultPreferences()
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

func seededApartment(prefs models.Preferences) *models.Apartment {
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

func newTestServer(t *testing.T) *Server {
	t.Helper()
	store, err := data.Open(filepath.Join(t.TempDir(), "app.db"))
	if err != nil {
		t.Fatalf("open store: %v", err)
	}
	return &Server{
		config:  Config{FrontendOrigin: "http://localhost:5173"},
		store:   store,
		clients: integrations.NewClients("", "", "", ""),
	}
}
