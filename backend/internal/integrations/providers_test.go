package integrations

import (
	"context"
	"io"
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
	if got := classifyPOI(map[string]string{"railway": "station", "station": "subway"}); got != "subway" {
		t.Fatalf("expected railway=station + station=subway to classify as subway, got %q", got)
	}
	if got := classifyPOI(map[string]string{"railway": "station"}); got != "train" {
		t.Fatalf("expected railway=station (no station=subway) to classify as train, got %q", got)
	}
	if got := classifyPOI(map[string]string{"highway": "bus_stop"}); got != "bus" {
		t.Fatalf("expected highway=bus_stop to classify as bus, got %q", got)
	}
	if got := classifyPOI(map[string]string{"public_transport": "stop_position"}); got != "bus" {
		t.Fatalf("expected public_transport=stop_position to classify as bus, got %q", got)
	}
}

func TestShouldResolvePlaceIDExcludesTransitTypes(t *testing.T) {
	tests := []struct {
		name     string
		poiType  string
		expected bool
	}{
		{"subway transit type excluded", "subway", false},
		{"train transit type excluded", "train", false},
		{"bus transit type excluded", "bus", false},
		{"restaurant should resolve", "restaurant", true},
		{"pharmacy should resolve", "pharmacy", true},
		{"park should resolve", "park", true},
		{"shopping should resolve", "shopping", true},
	}
	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			poi := models.POIPoint{Type: tt.poiType}
			if got := shouldResolvePlaceID(poi); got != tt.expected {
				t.Fatalf("shouldResolvePlaceID(%q) = %v, want %v", tt.poiType, got, tt.expected)
			}
		})
	}
}

func TestCollectPOIPointsCapsEachCategory(t *testing.T) {
	elements := make([]osmElement, 0, 9)
	for i := range 5 {
		elements = append(elements, osmElement{
			ID:  int64(i + 1),
			Lat: 40.0 + float64(i)*0.001,
			Lon: -73.0,
			Tags: map[string]string{
				"amenity": "cafe",
				"name":    "Cafe",
			},
		})
	}
	for i := range 4 {
		elements = append(elements, osmElement{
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
	elements := []osmElement{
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
	httpClient := &http.Client{
		Transport: roundTripperFunc(func(req *http.Request) (*http.Response, error) {
			t.Fatalf("unexpected rentcast request: %s", req.URL.String())
			return nil, nil
		}),
	}
	clients := NewClientsWithVendorPolicy(httpClient, "", "", "test-key", false)

	err, failedDomains := clients.Refresh(context.Background(), nil, apartment, models.DefaultScoring(), []models.RefreshDomain{models.RefreshVendor})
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
	httpClient := &http.Client{
		Transport: roundTripperFunc(func(req *http.Request) (*http.Response, error) {
			t.Fatalf("unexpected rentcast request: %s", req.URL.String())
			return nil, nil
		}),
	}
	clients := NewClientsWithVendorPolicy(httpClient, "", "", "test-key", false)
	apartment := &models.Apartment{
		AddressInput: "123 Example St, Brooklyn, NY",
		Latitude:     40.6840,
		Longitude:    -73.9772,
	}

	err, failedDomains := clients.Refresh(
		context.Background(),
		nil,
		apartment,
		models.DefaultScoring(),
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
	httpClient := &http.Client{
		Transport: roundTripperFunc(func(req *http.Request) (*http.Response, error) {
			t.Fatalf("unexpected outbound request: %s", req.URL.String())
			return nil, nil
		}),
	}
	clients := NewClientsWithVendorPolicy(httpClient, "", "", "test-key", true)
	apartment := &models.Apartment{}

	err, failedDomains := clients.Refresh(
		context.Background(),
		nil,
		apartment,
		models.DefaultScoring(),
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

func TestNormalizeRentCastAddress(t *testing.T) {
	tests := []struct {
		name     string
		input    string
		expected string
	}{
		{"strips unit number with hash", "400 West 113th Street #710", "400 West 113th Street"},
		{"strips multi-char unit suffix", "620 West 153rd Street #6A", "620 West 153rd Street"},
		{"preserves clean address with state", "92 E 7th St, New York, NY", "92 E 7th St, New York, NY"},
		{"preserves address with state and zip", "350 5th Ave, New York, NY 10001", "350 5th Ave, New York, NY 10001"},
		{"strips hash with trailing comma", "72-01 Queens Boulevard #220", "72-01 Queens Boulevard"},
		{"handles whitespace around hash", " 100 Main St # 3B ", "100 Main St"},
		{"empty string returns empty", "", ""},
		{"no hash returns same", "123 Broadway, New York, NY", "123 Broadway, New York, NY"},
		{"trailing comma trimmed", "500 Park Ave, ", "500 Park Ave"},
	}
	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			got := normalizeRentCastAddress(tt.input)
			if got != tt.expected {
				t.Errorf("normalizeRentCastAddress(%q) = %q, want %q", tt.input, got, tt.expected)
			}
		})
	}
}

func TestFetchRentCastExtractsAllFields(t *testing.T) {
	httpClient := &http.Client{
		Transport: roundTripperFunc(func(req *http.Request) (*http.Response, error) {
			return &http.Response{
				StatusCode: 200,
				Header:     http.Header{"Content-Type": []string{"application/json"}},
				Body: io.NopCloser(strings.NewReader(`[{
					"id": "prop-456",
					"bedrooms": 2,
					"bathrooms": 1.5,
					"squareFootage": 950,
					"yearBuilt": 1985,
					"lastSalePrice": 420000,
					"propertyType": "Apartment",
					"features": {"floorCount": 1, "garage": false, "pool": false, "cooling": true}
				}]`)),
			}, nil
		}),
	}
	clients := NewClientsWithVendorPolicy(httpClient, "", "", "test-key", true)

	vendor, propertyType, err := clients.rentcast.fetchProperty(context.Background(), "123 Test St, New York, NY", 0, 0)
	if err != nil {
		t.Fatalf("fetchProperty returned error: %v", err)
	}
	if vendor.SourceListingID != "prop-456" {
		t.Fatalf("expected SourceListingID 'prop-456', got %q", vendor.SourceListingID)
	}
	if vendor.Bedrooms != 2 {
		t.Fatalf("expected Bedrooms 2, got %v", vendor.Bedrooms)
	}
	if vendor.Bathrooms != 1.5 {
		t.Fatalf("expected Bathrooms 1.5, got %v", vendor.Bathrooms)
	}
	if vendor.SquareFeet != 950 {
		t.Fatalf("expected SquareFeet 950, got %v", vendor.SquareFeet)
	}
	if vendor.YearBuilt != 1985 {
		t.Fatalf("expected YearBuilt 1985, got %v", vendor.YearBuilt)
	}
	if vendor.LastSalePrice != 420000 {
		t.Fatalf("expected LastSalePrice 420000, got %v", vendor.LastSalePrice)
	}
	if vendor.FeaturesJSON == "" {
		t.Fatal("expected non-empty FeaturesJSON")
	}
	if vendor.Provider != "rentcast" {
		t.Fatalf("expected Provider 'rentcast', got %q", vendor.Provider)
	}
	if vendor.Rent != 0 {
		t.Fatalf("expected Rent 0 (not populated by Property Records endpoint), got %v", vendor.Rent)
	}
	if propertyType != "Apartment" {
		t.Fatalf("expected propertyType 'Apartment', got %q", propertyType)
	}
}

func TestFetchRentCastMissingOptionalFields(t *testing.T) {
	httpClient := &http.Client{
		Transport: roundTripperFunc(func(req *http.Request) (*http.Response, error) {
			return &http.Response{
				StatusCode: 200,
				Header:     http.Header{"Content-Type": []string{"application/json"}},
				Body: io.NopCloser(strings.NewReader(`[{
					"id": "minimal-789",
					"bedrooms": 1,
					"bathrooms": 1,
					"squareFootage": 500
				}]`)),
			}, nil
		}),
	}
	clients := NewClientsWithVendorPolicy(httpClient, "", "", "test-key", true)

	vendor, propertyType, err := clients.rentcast.fetchProperty(context.Background(), "456 Minimal Ave", 0, 0)
	if err != nil {
		t.Fatalf("fetchProperty returned error: %v", err)
	}
	if vendor.SourceListingID != "minimal-789" {
		t.Fatalf("expected SourceListingID 'minimal-789', got %q", vendor.SourceListingID)
	}
	if vendor.Bedrooms != 1 {
		t.Fatalf("expected Bedrooms 1, got %v", vendor.Bedrooms)
	}
	if vendor.YearBuilt != 0 {
		t.Fatalf("expected YearBuilt 0 (missing), got %v", vendor.YearBuilt)
	}
	if vendor.LastSalePrice != 0 {
		t.Fatalf("expected LastSalePrice 0 (missing), got %v", vendor.LastSalePrice)
	}
	if vendor.FeaturesJSON != "" {
		t.Fatalf("expected empty FeaturesJSON (missing), got %q", vendor.FeaturesJSON)
	}
	if propertyType != "" && propertyType != "<nil>" {
		t.Fatalf("expected empty propertyType (missing), got %q", propertyType)
	}
}

func TestFetchRentEstimateWithAttributes(t *testing.T) {
	httpClient := &http.Client{
		Transport: roundTripperFunc(func(req *http.Request) (*http.Response, error) {
			return &http.Response{
				StatusCode: 200,
				Header:     http.Header{"Content-Type": []string{"application/json"}},
				Body:       io.NopCloser(strings.NewReader(`{"rent": 3200, "rentRangeLow": 3100, "rentRangeHigh": 3350}`)),
			}, nil
		}),
	}
	clients := NewClientsWithVendorPolicy(httpClient, "", "", "test-key", true)

	rent, rentLow, rentHigh, _, _, _, _, err := clients.rentcast.fetchEstimate(context.Background(), "123 Main St, NY", 0, 0, "Apartment", 2, 1.5, 950)
	if err != nil {
		t.Fatalf("fetchEstimate returned error: %v", err)
	}
	if rent != 3200 {
		t.Fatalf("expected rent 3200, got %v", rent)
	}
	if rentLow != 3100 {
		t.Fatalf("expected rentRangeLow 3100, got %v", rentLow)
	}
	if rentHigh != 3350 {
		t.Fatalf("expected rentRangeHigh 3350, got %v", rentHigh)
	}
}

func TestFetchRentEstimate404PartialSuccess(t *testing.T) {
	httpClient := &http.Client{
		Transport: roundTripperFunc(func(req *http.Request) (*http.Response, error) {
			return &http.Response{
				StatusCode: 404,
				Body:       io.NopCloser(strings.NewReader(`{"status": 404, "message": "Not found"}`)),
			}, nil
		}),
	}
	clients := NewClientsWithVendorPolicy(httpClient, "", "", "test-key", true)

	_, _, _, _, _, _, _, err := clients.rentcast.fetchEstimate(context.Background(), "Unknown Address", 0, 0, "", 0, 0, 0)
	if err == nil {
		t.Fatal("expected error for 404, got nil")
	}
}

func TestFetchRentEstimateWithoutAttributes(t *testing.T) {
	var receivedURL string
	httpClient := &http.Client{
		Transport: roundTripperFunc(func(req *http.Request) (*http.Response, error) {
			receivedURL = req.URL.String()
			return &http.Response{
				StatusCode: 200,
				Header:     http.Header{"Content-Type": []string{"application/json"}},
				Body:       io.NopCloser(strings.NewReader(`{"rent": 2800, "rentRangeLow": 0, "rentRangeHigh": 0}`)),
			}, nil
		}),
	}
	clients := NewClientsWithVendorPolicy(httpClient, "", "", "test-key", true)

	rent, _, _, _, _, _, _, err := clients.rentcast.fetchEstimate(context.Background(), "123 Main St", 0, 0, "", 0, 0, 0)
	if err != nil {
		t.Fatalf("fetchEstimate returned error: %v", err)
	}
	if rent != 2800 {
		t.Fatalf("expected rent 2800, got %v", rent)
	}
	if strings.Contains(receivedURL, "bedrooms") || strings.Contains(receivedURL, "bathrooms") || strings.Contains(receivedURL, "squareFootage") || strings.Contains(receivedURL, "propertyType") {
		t.Fatalf("expected no property attribute params when zero, got URL: %s", receivedURL)
	}
}
