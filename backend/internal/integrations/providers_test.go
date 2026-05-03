package integrations

import (
	"context"
	"net/http"
	"reflect"
	"strings"
	"testing"
	"time"

	"nycmetrostay/backend/internal/models"
)

type roundTripperFunc func(*http.Request) (*http.Response, error)

func (fn roundTripperFunc) RoundTrip(req *http.Request) (*http.Response, error) {
	return fn(req)
}

func TestRouteTopCandidatesWithSelectsBestRoutedCandidate(t *testing.T) {
	candidates := []candidate{
		{Identifier: "a", Name: "A", Distance: 1, Latitude: 1, Longitude: 1},
		{Identifier: "b", Name: "B", Distance: 2, Latitude: 2, Longitude: 2},
		{Identifier: "c", Name: "C", Distance: 3, Latitude: 3, Longitude: 3},
	}
	routed, err := routeTopCandidatesWith(candidates, 2, func(candidate candidate) (int, error) {
		switch candidate.Identifier {
		case "a":
			return 12, nil
		case "b":
			return 7, nil
		default:
			return 3, nil
		}
	})
	if err != nil {
		t.Fatalf("routeTopCandidatesWith returned error: %v", err)
	}
	if len(routed) != 2 {
		t.Fatalf("expected 2 routed candidates, got %d", len(routed))
	}
	if routed[0].Identifier != "b" {
		t.Fatalf("expected best routed candidate to be b, got %s", routed[0].Identifier)
	}
	if routed[1].Identifier != "a" {
		t.Fatalf("expected second candidate to be a, got %s", routed[1].Identifier)
	}

	if _, err := routeTopCandidatesWith(nil, 3, func(candidate candidate) (int, error) { return 0, nil }); err == nil {
		t.Fatalf("expected empty candidate list to fail")
	}
}

func TestClassifyPOISeparatesCoffeeAndBar(t *testing.T) {
	if got := classifyPOI(map[string]string{"amenity": "cafe"}); got != "coffee" {
		t.Fatalf("expected cafe to classify as coffee, got %q", got)
	}
	if got := classifyPOI(map[string]string{"amenity": "bar"}); got != "bar" {
		t.Fatalf("expected bar to classify as bar, got %q", got)
	}
	if got := classifyPOI(map[string]string{"amenity": "restaurant"}); got != "restaurant" {
		t.Fatalf("expected restaurant to classify as restaurant, got %q", got)
	}
}

func TestCollectPOIPointsCapsEachCategory(t *testing.T) {
	elements := make([]overpassElement, 0, 9)
	for i := 0; i < 5; i++ {
		elements = append(elements, overpassElement{
			ID:  int64(i + 1),
			Lat: 40.0 + float64(i)*0.001,
			Lon: -73.0,
			Tags: map[string]string{
				"amenity": "cafe",
				"name":    "Cafe",
			},
		})
	}
	for i := 0; i < 4; i++ {
		elements = append(elements, overpassElement{
			ID:  int64(100 + i),
			Lat: 40.1 + float64(i)*0.001,
			Lon: -73.01,
			Tags: map[string]string{
				"amenity": "bar",
				"name":    "Bar",
			},
		})
	}
	points := collectPOIPoints(7, 40.0, -73.0, elements, 3, nil)
	if len(points) != 6 {
		t.Fatalf("expected 6 retained poi points, got %d", len(points))
	}
	coffeeIDs := make([]int64, 0, 3)
	barIDs := make([]int64, 0, 3)
	for _, point := range points {
		switch point.Type {
		case "coffee":
			coffeeIDs = append(coffeeIDs, point.OSMID)
		case "bar":
			barIDs = append(barIDs, point.OSMID)
		}
	}
	if len(coffeeIDs) != 3 {
		t.Fatalf("expected 3 coffee points, got %d", len(coffeeIDs))
	}
	if coffeeIDs[0] != 1 || coffeeIDs[1] != 2 || coffeeIDs[2] != 3 {
		t.Fatalf("expected nearest 3 coffee points to be retained, got %v", coffeeIDs)
	}
	if len(barIDs) != 3 {
		t.Fatalf("expected 3 bar points, got %d", len(barIDs))
	}
	if barIDs[0] != 100 || barIDs[1] != 101 || barIDs[2] != 102 {
		t.Fatalf("expected nearest 3 bar points to be retained, got %v", barIDs)
	}
}

func TestCollectSubwayPointsCapsAndSorts(t *testing.T) {
	elements := []overpassElement{
		{ID: 3, Lat: 40.01, Lon: -73.0, Tags: map[string]string{"name": "Far"}},
		{ID: 1, Lat: 40.0001, Lon: -73.0, Tags: map[string]string{"name": "Near"}},
		{ID: 2, Lat: 40.005, Lon: -73.0, Tags: map[string]string{"name": "Middle"}},
		{ID: 4, Lat: 40.02, Lon: -73.0, Tags: map[string]string{"name": "Farthest"}},
	}
	points := collectSubwayPoints(9, 40.0, -73.0, elements, 3)
	if len(points) != 3 {
		t.Fatalf("expected 3 subway points, got %d", len(points))
	}
	if points[0].Name != "Near" {
		t.Fatalf("expected nearest subway first, got %q", points[0].Name)
	}
	if points[2].Name != "Far" {
		t.Fatalf("expected third subway point to be the next nearest, got %q", points[2].Name)
	}
}

func TestRefreshUsesCachedRentCastSuggestionWithoutRefetchWhenVendorPolicyDisabled(t *testing.T) {
	cached := models.VendorResult{
		Provider:        "rentcast",
		SourceName:      "RentCast",
		Confidence:      models.ConfidenceMedium,
		SourceListingID: "cached-123",
		Rent:            3200,
		Bedrooms:        1,
		Bathrooms:       1,
		SquareFeet:      750,
	}
	apartment := &models.Apartment{
		AddressInput:          "123 Example St, Brooklyn, NY",
		VendorPayloadJSON:     mustJSON(cached),
		VendorRefreshedAt:     func() *time.Time { now := time.Now().UTC(); return &now }(),
		VendorSuggestion:      nil,
		GeocodedAt:            nil,
		CommuteRefreshedAt:    nil,
		SubwayRefreshedAt:     nil,
		POIScoringRefreshedAt: nil,
	}
	clients := NewClientsWithVendorPolicy("", "", "", "test-key", false)
	clients.httpClient = &http.Client{
		Transport: roundTripperFunc(func(req *http.Request) (*http.Response, error) {
			t.Fatalf("unexpected rentcast request: %s", req.URL.String())
			return nil, nil
		}),
	}

	err, failedDomains := clients.Refresh(context.Background(), nil, apartment, models.DefaultPreferences(), []models.RefreshDomain{models.RefreshVendor})
	if err != nil {
		t.Fatalf("refresh returned error: %v", err)
	}
	if len(failedDomains) != 0 {
		t.Fatalf("expected no failed domains, got %v", failedDomains)
	}
	if apartment.VendorSuggestion == nil {
		t.Fatal("expected cached vendor suggestion to be preserved")
	}
	if apartment.VendorSuggestion.Rent != cached.Rent {
		t.Fatalf("expected cached rent %v, got %v", cached.Rent, apartment.VendorSuggestion.Rent)
	}
	if apartment.VendorRefreshedAt == nil {
		t.Fatal("expected cached vendor refreshed timestamp to remain set")
	}
}

func TestRefreshBlocksLiveRentCastWhenVendorPolicyDisabled(t *testing.T) {
	clients := NewClientsWithVendorPolicy("", "", "", "test-key", false)
	clients.httpClient = &http.Client{
		Transport: roundTripperFunc(func(req *http.Request) (*http.Response, error) {
			t.Fatalf("unexpected rentcast request: %s", req.URL.String())
			return nil, nil
		}),
	}
	apartment := &models.Apartment{
		AddressInput: "123 Example St, Brooklyn, NY",
		Latitude:     40.6840,
		Longitude:    -73.9772,
	}

	err, failedDomains := clients.Refresh(
		context.Background(),
		nil,
		apartment,
		models.DefaultPreferences(),
		[]models.RefreshDomain{models.RefreshVendor},
	)

	if err == nil || !strings.Contains(err.Error(), "vendor") {
		t.Fatalf("expected vendor policy error, got %v", err)
	}
	if !reflect.DeepEqual(failedDomains, []string{string(models.RefreshVendor)}) {
		t.Fatalf("expected vendor to be the only failed domain, got %v", failedDomains)
	}
	if apartment.VendorSuggestion != nil {
		t.Fatal("expected no vendor suggestion when live enrichment is disabled and nothing is cached")
	}
}

func TestRefreshDefaultDomainsExcludeVendor(t *testing.T) {
	clients := NewClientsWithVendorPolicy("", "", "", "test-key", true)
	clients.httpClient = &http.Client{
		Transport: roundTripperFunc(func(req *http.Request) (*http.Response, error) {
			t.Fatalf("unexpected outbound request: %s", req.URL.String())
			return nil, nil
		}),
	}
	apartment := &models.Apartment{}

	err, failedDomains := clients.Refresh(
		context.Background(),
		nil,
		apartment,
		models.DefaultPreferences(),
		nil,
	)

	if err != nil {
		t.Fatalf("expected early refresh return without error, got %v", err)
	}
	if !reflect.DeepEqual(failedDomains, []string{string(models.RefreshGeocode)}) {
		t.Fatalf("expected only geocode to fail for empty-domain refresh, got %v", failedDomains)
	}
	if apartment.VendorSuggestion != nil {
		t.Fatal("expected implicit refresh to leave vendor suggestion untouched")
	}
}
