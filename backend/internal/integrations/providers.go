package integrations

import (
	"bytes"
	"context"
	"crypto/tls"
	"encoding/json"
	"fmt"
	"io"
	"math"
	"net/http"
	"net/url"
	"os"
	"slices"
	"sort"
	"strconv"
	"strings"
	"sync"
	"time"

	"github.com/paulmach/osm"
	"github.com/prometheus/client_golang/prometheus"

	"nycmetrostay/backend/internal/data"
	"nycmetrostay/backend/internal/metrics"
	"nycmetrostay/backend/internal/models"
)

type Clients struct {
	httpClient          *http.Client
	googleMapsKey       string
	openRouteServiceKey string
	rentCastKey         string
	rentCastEnabled     bool
	overpassCache       *providerCache
	geocodeCache        *providerCache
	googleMapsBaseURL   string
	overpassBaseURL     string
	openRouteBaseURL    string
	osrmBaseURL         string
	nominatimBaseURL    string
	rentCastBaseURL     string
}

func defaultString(val, fallback string) string {
	if val == "" {
		return fallback
	}
	return val
}

// --- In-memory cache with TTL ---

type cacheEntry struct {
	value     any
	expiresAt time.Time
}

type providerCache struct {
	mu    sync.RWMutex
	items map[string]*cacheEntry
}

func newProviderCache() *providerCache {
	return &providerCache{items: make(map[string]*cacheEntry)}
}

func (c *providerCache) get(key string) (any, bool) {
	c.mu.RLock()
	entry, ok := c.items[key]
	c.mu.RUnlock()
	if !ok || time.Now().After(entry.expiresAt) {
		return nil, false
	}
	return entry.value, true
}

func (c *providerCache) set(key string, value any, ttl time.Duration) {
	c.mu.Lock()
	c.items[key] = &cacheEntry{value: value, expiresAt: time.Now().Add(ttl)}
	c.mu.Unlock()
}

type providerLogEvent struct {
	Level      string `json:"level"`
	Component  string `json:"component"`
	Operation  string `json:"operation"`
	RequestID  string `json:"request_id,omitempty"`
	Provider   string `json:"provider,omitempty"`
	Status     string `json:"status,omitempty"`
	DurationMS int64  `json:"duration_ms,omitempty"`
	Error      string `json:"error,omitempty"`
}

const requestIDContextKey = "nycmetrostay.request_id"

const (
	scoringCandidateRadiusMiles  = 1.0
	scoringRedundancyRadiusMiles = 0.5
	routeCandidateLimit          = 5
	retainedPOICategoryLimit     = 10
)

func NewClients(googleMapsKey, openRouteServiceKey, rentCastKey string, baseURLs ...string) *Clients {
	return NewClientsWithVendorPolicy(
		googleMapsKey,
		openRouteServiceKey,
		rentCastKey,
		rentCastEnrichmentEnabledFromEnv(),
		baseURLs...,
	)
}

func NewClientsWithVendorPolicy(googleMapsKey, openRouteServiceKey, rentCastKey string, rentCastEnabled bool, baseURLs ...string) *Clients {
	c := &Clients{
		httpClient: &http.Client{
			Timeout: 20 * time.Second,
			Transport: &http.Transport{
				TLSClientConfig: &tls.Config{
					MinVersion: tls.VersionTLS12,
				},
				ForceAttemptHTTP2: false,
			},
		},
		googleMapsKey:       googleMapsKey,
		openRouteServiceKey: openRouteServiceKey,
		rentCastKey:         rentCastKey,
		rentCastEnabled:     rentCastEnabled,
		overpassCache:       newProviderCache(),
		geocodeCache:        newProviderCache(),
	}
	if len(baseURLs) > 0 {
		c.googleMapsBaseURL = baseURLs[0]
	}
	if len(baseURLs) > 1 {
		c.overpassBaseURL = baseURLs[1]
	}
	if len(baseURLs) > 2 {
		c.openRouteBaseURL = baseURLs[2]
	}
	if len(baseURLs) > 3 {
		c.osrmBaseURL = baseURLs[3]
	}
	if len(baseURLs) > 4 {
		c.nominatimBaseURL = baseURLs[4]
	}
	if len(baseURLs) > 5 {
		c.rentCastBaseURL = baseURLs[5]
	}
	return c
}

func (c *Clients) Refresh(ctx context.Context, store *data.Store, apartment *models.Apartment, prefs models.Scoring, domains []models.RefreshDomain) (error, []string) {
	if len(domains) == 0 {
		domains = []models.RefreshDomain{
			models.RefreshGeocode,
			models.RefreshCommute,
			models.RefreshSubway,
			models.RefreshPOI,
		}
	}
	domainSet := map[models.RefreshDomain]bool{}
	for _, domain := range domains {
		domainSet[domain] = true
	}
	var failedDomains []string
	now := time.Now().UTC()
	previousLat := apartment.Latitude
	previousLon := apartment.Longitude
	// RentCast vendor enrichment is cached per apartment via persisted payloads.
	// Geocode, commute, subway, and POI remain live provider calls.
	if domainSet[models.RefreshVendor] {
		if vendor, ok := cachedRentCastSuggestion(apartment); ok {
			apartment.VendorSuggestion = &vendor
			if strings.TrimSpace(apartment.VendorPayloadJSON) == "" {
				apartment.VendorPayloadJSON = mustJSON(vendor)
			}
		} else if !c.rentCastEnabled {
			failedDomains = append(failedDomains, string(models.RefreshVendor))
		} else if vendor, propertyType, err := c.fetchRentCast(ctx, apartment.AddressInput, apartment.Latitude, apartment.Longitude); err == nil {
			// Rent Estimate for actual rent data (partial success if this fails)
			if rent, rentLow, rentHigh, subjBeds, subjBaths, subjSqft, subjType, avmErr := c.fetchRentEstimate(ctx, apartment.AddressInput, apartment.Latitude, apartment.Longitude, propertyType, vendor.Bedrooms, vendor.Bathrooms, vendor.SquareFeet); avmErr == nil {
				vendor.Rent = rent
				vendor.RentRangeLow = rentLow
				vendor.RentRangeHigh = rentHigh
				// Cross-reference: fill gaps from subject property when properties data is zero
				if vendor.Bedrooms == 0 {
					vendor.Bedrooms = subjBeds
				}
				if vendor.Bathrooms == 0 {
					vendor.Bathrooms = subjBaths
				}
				if vendor.SquareFeet == 0 {
					vendor.SquareFeet = subjSqft
				}
				if propertyType == "" || propertyType == "<nil>" {
					propertyType = subjType
				}
			}
			apartment.VendorPayloadJSON = mustJSON(vendor)
			apartment.VendorSuggestion = &vendor
			apartment.VendorRefreshedAt = &now
		} else {
			failedDomains = append(failedDomains, string(models.RefreshVendor))
		}
	}
	if domainSet[models.RefreshGeocode] {
		if geocode, err := c.geocode(ctx, apartment.AddressInput); err == nil {
			apartment.AddressNormalized = geocode.NormalizedAddress
			apartment.Latitude = geocode.Latitude
			apartment.Longitude = geocode.Longitude
			apartment.GooglePlaceID = geocode.GooglePlaceID
			apartment.GeocodePayloadJSON = ""
			apartment.GeocodedAt = &now
		} else {
			failedDomains = append(failedDomains, string(models.RefreshGeocode))
		}
	}
	if coordinatesChanged(previousLat, previousLon, apartment.Latitude, apartment.Longitude) {
		apartment.CommutePayloadJSON = ""
		apartment.CommuteRefreshedAt = nil
		apartment.SubwayScoringPayloadJSON = ""
		apartment.SubwayPayloadJSON = ""
		apartment.SubwayRefreshedAt = nil
		apartment.POIScoringPayloadJSON = ""
		apartment.POIScoringRefreshedAt = nil
		apartment.POIDisplayPayloadJSON = ""
		apartment.POIPayloadJSON = ""
		apartment.POIDisplayRefreshedAt = nil
		apartment.POIRefreshedAt = nil
	}
	if apartment.Latitude == 0 || apartment.Longitude == 0 {
		return nil, failedDomains
	}
	refreshMapData := domainSet[models.RefreshMapData]
	if domainSet[models.RefreshCommute] || refreshMapData {
		if commute, err := c.commute(ctx, store, apartment, prefs); err == nil {
			apartment.CommutePayloadJSON = mustJSON(commute)
			apartment.CommuteRefreshedAt = &now
		} else {
			failedDomains = append(failedDomains, string(models.RefreshCommute))
		}
	}
	if domainSet[models.RefreshSubway] {
		if subway, err := c.subwayScoring(ctx, store, apartment, apartment.Latitude, apartment.Longitude); err == nil {
			apartment.SubwayScoringPayloadJSON = mustJSON(subway)
			apartment.SubwayPayloadJSON = apartment.SubwayScoringPayloadJSON
			apartment.SubwayRefreshedAt = &now
		} else {
			failedDomains = append(failedDomains, string(models.RefreshSubway))
		}
	}
	if domainSet[models.RefreshPOI] {
		if scoringPOI, err := c.poiScoring(ctx, apartment.Latitude, apartment.Longitude); err != nil {
			failedDomains = append(failedDomains, string(models.RefreshPOI))
		} else {
			apartment.POIScoringPayloadJSON = mustJSON(scoringPOI)
			apartment.POIScoringRefreshedAt = &now
		}
		if displayPOI, err := c.poiDisplay(ctx, store, apartment, apartment.Latitude, apartment.Longitude, prefs.POIRadiusMiles); err != nil {
			failedDomains = append(failedDomains, string(models.RefreshPOI))
		} else {
			apartment.POIDisplayPayloadJSON = mustJSON(displayPOI)
			apartment.POIDisplayRefreshedAt = &now
			apartment.POIRefreshedAt = &now
		}
	}
	if refreshMapData && !domainSet[models.RefreshPOI] {
		if displayPOI, err := c.poiDisplay(ctx, store, apartment, apartment.Latitude, apartment.Longitude, prefs.POIRadiusMiles); err != nil {
			failedDomains = append(failedDomains, string(models.RefreshMapData))
		} else {
			apartment.POIDisplayPayloadJSON = mustJSON(displayPOI)
			apartment.POIDisplayRefreshedAt = &now
			apartment.POIRefreshedAt = &now
		}
	}
	if len(failedDomains) > 0 {
		return fmt.Errorf("partial refresh: %s", strings.Join(failedDomains, ", ")), failedDomains
	}
	return nil, nil
}

func cachedRentCastSuggestion(apartment *models.Apartment) (models.VendorResult, bool) {
	if apartment == nil {
		return models.VendorResult{}, false
	}
	if apartment.VendorSuggestion != nil {
		cached := *apartment.VendorSuggestion
		if strings.TrimSpace(cached.Provider) == "" {
			cached.Provider = "rentcast"
		}
		return cached, true
	}
	raw := strings.TrimSpace(apartment.VendorPayloadJSON)
	if raw == "" {
		return models.VendorResult{}, false
	}
	var suggestion models.VendorResult
	if err := json.Unmarshal([]byte(raw), &suggestion); err != nil {
		return models.VendorResult{}, false
	}
	if strings.TrimSpace(suggestion.Provider) == "" {
		suggestion.Provider = "rentcast"
	}
	return suggestion, true
}

func rentCastEnrichmentEnabledFromEnv() bool {
	value := os.Getenv("RENTCAST_ENRICHMENT_ENABLED")
	if value == "" {
		return false
	}
	enabled, err := strconv.ParseBool(value)
	if err != nil {
		return false
	}
	return enabled
}

func (c *Clients) fetchRentCast(ctx context.Context, address string, lat, lon float64) (models.VendorResult, string, error) {
	start := time.Now()
	var err error
	defer func() {
		observeProvider(ctx, "rentcast", "fetch", start, err)
		status := "ok"
		if err != nil {
			status = "error"
		}
		metrics.RentCastAPICallsTotal.WithLabelValues("properties", status).Inc()
	}()
	normalized := normalizeRentCastAddress(address)
	if c.rentCastKey == "" || strings.TrimSpace(normalized) == "" {
		err = fmt.Errorf("rentcast unavailable")
		return models.VendorResult{}, "", err
	}
	endpoint := defaultString(c.rentCastBaseURL, "https://api.rentcast.io") + "/v1/properties"
	query := url.Values{}
	query.Set("address", normalized)
	query.Set("limit", "1")
	if lat != 0 && lon != 0 {
		query.Set("latitude", strconv.FormatFloat(lat, 'f', -1, 64))
		query.Set("longitude", strconv.FormatFloat(lon, 'f', -1, 64))
		query.Set("radius", "0.01")
	}
	req, err := http.NewRequestWithContext(ctx, http.MethodGet, endpoint+"?"+query.Encode(), nil)
	if err != nil {
		return models.VendorResult{}, "", err
	}
	req.Header.Set("X-Api-Key", c.rentCastKey)
	resp, err := c.httpClient.Do(req)
	if err != nil {
		return models.VendorResult{}, "", err
	}
	defer resp.Body.Close()
	if resp.StatusCode >= 300 {
		err = fmt.Errorf("rentcast status %d", resp.StatusCode)
		return models.VendorResult{}, "", err
	}
	var payload []map[string]any
	if decodeErr := json.NewDecoder(resp.Body).Decode(&payload); decodeErr != nil {
		err = decodeErr
		return models.VendorResult{}, "", err
	}
	if len(payload) == 0 {
		err = fmt.Errorf("rentcast empty")
		return models.VendorResult{}, "", err
	}
	item := payload[0]
	result := models.VendorResult{Provider: "rentcast", SourceName: "RentCast", Confidence: models.ConfidenceMedium}
	result.SourceListingID = asString(item["id"])
	result.Bedrooms = asFloat(item["bedrooms"])
	result.Bathrooms = asFloat(item["bathrooms"])
	result.SquareFeet = asFloat(item["squareFootage"])
	result.YearBuilt = asFloat(item["yearBuilt"])
	result.LastSalePrice = asFloat(item["lastSalePrice"])
	if features, ok := item["features"].(map[string]any); ok && len(features) > 0 {
		if encoded, encErr := json.Marshal(features); encErr == nil {
			result.FeaturesJSON = string(encoded)
		}
	}
	propertyType := asString(item["propertyType"])
	return result, propertyType, nil
}

func (c *Clients) fetchRentEstimate(ctx context.Context, address string, lat, lon float64, propertyType string, bedrooms, bathrooms, squareFootage float64) (float64, float64, float64, float64, float64, float64, string, error) {
	start := time.Now()
	var err error
	defer func() {
		observeProvider(ctx, "rentcast", "avm", start, err)
		status := "ok"
		if err != nil {
			status = "error"
		}
		metrics.RentCastAPICallsTotal.WithLabelValues("avm", status).Inc()
	}()
	normalized := normalizeRentCastAddress(address)
	if c.rentCastKey == "" || strings.TrimSpace(normalized) == "" {
		err = fmt.Errorf("rentcast avm unavailable")
		return 0, 0, 0, 0, 0, 0, "", err
	}
	endpoint := defaultString(c.rentCastBaseURL, "https://api.rentcast.io") + "/v1/avm/rent/long-term"
	query := url.Values{}
	query.Set("address", normalized)
	query.Set("lookupSubjectAttributes", "true")
	if lat != 0 && lon != 0 {
		query.Set("latitude", strconv.FormatFloat(lat, 'f', -1, 64))
		query.Set("longitude", strconv.FormatFloat(lon, 'f', -1, 64))
		query.Set("maxRadius", "0.01")
	}
	if propertyType != "" && propertyType != "<nil>" {
		query.Set("propertyType", propertyType)
	}
	if bedrooms > 0 {
		query.Set("bedrooms", strconv.FormatFloat(bedrooms, 'f', -1, 64))
	}
	if bathrooms > 0 {
		query.Set("bathrooms", strconv.FormatFloat(bathrooms, 'f', -1, 64))
	}
	if squareFootage > 0 {
		query.Set("squareFootage", strconv.FormatFloat(squareFootage, 'f', -1, 64))
	}
	req, reqErr := http.NewRequestWithContext(ctx, http.MethodGet, endpoint+"?"+query.Encode(), nil)
	if reqErr != nil {
		err = reqErr
		return 0, 0, 0, 0, 0, 0, "", err
	}
	req.Header.Set("X-Api-Key", c.rentCastKey)
	resp, respErr := c.httpClient.Do(req)
	if respErr != nil {
		err = respErr
		return 0, 0, 0, 0, 0, 0, "", err
	}
	defer resp.Body.Close()
	if resp.StatusCode >= 300 {
		err = fmt.Errorf("rentcast avm status %d", resp.StatusCode)
		return 0, 0, 0, 0, 0, 0, "", err
	}
	var payload struct {
		Rent            float64 `json:"rent"`
		RentRangeLow    float64 `json:"rentRangeLow"`
		RentRangeHigh   float64 `json:"rentRangeHigh"`
		SubjectProperty struct {
			Bedrooms      float64 `json:"bedrooms"`
			Bathrooms     float64 `json:"bathrooms"`
			SquareFootage float64 `json:"squareFootage"`
			YearBuilt     float64 `json:"yearBuilt"`
			PropertyType  string  `json:"propertyType"`
		} `json:"subjectProperty"`
	}
	if decodeErr := json.NewDecoder(resp.Body).Decode(&payload); decodeErr != nil {
		err = decodeErr
		return 0, 0, 0, 0, 0, 0, "", err
	}
	return payload.Rent, payload.RentRangeLow, payload.RentRangeHigh, payload.SubjectProperty.Bedrooms, payload.SubjectProperty.Bathrooms, payload.SubjectProperty.SquareFootage, payload.SubjectProperty.PropertyType, nil
}

func (c *Clients) resolvePlaceID(ctx context.Context, name string, lat, lon float64) (string, error) {
	start := time.Now()
	var err error
	defer func() { observeProvider(ctx, "google_places", "find_place", start, err) }()
	if c.googleMapsKey == "" || strings.TrimSpace(name) == "" {
		err = fmt.Errorf("google places unavailable")
		return "", err
	}
	query := url.Values{}
	query.Set("input", name)
	query.Set("inputtype", "textquery")
	query.Set("locationbias", fmt.Sprintf("circle:500@%f,%f", lat, lon))
	query.Set("fields", "place_id")
	query.Set("key", c.googleMapsKey)
	endpoint := defaultString(c.googleMapsBaseURL, "https://maps.googleapis.com") + "/maps/api/place/findplacefromtext/json?" + query.Encode()
	resp, reqErr := c.httpClient.Get(endpoint)
	if reqErr != nil {
		err = reqErr
		return "", err
	}
	defer resp.Body.Close()
	var payload struct {
		Candidates []struct {
			PlaceID string `json:"place_id"`
		} `json:"candidates"`
		Status string `json:"status"`
	}
	if decodeErr := json.NewDecoder(resp.Body).Decode(&payload); decodeErr != nil {
		err = decodeErr
		return "", err
	}
	if payload.Status != "OK" || len(payload.Candidates) == 0 {
		return "", nil // not found, no error
	}
	return payload.Candidates[0].PlaceID, nil
}

func (c *Clients) geocode(ctx context.Context, address string) (models.GeocodeResult, error) {
	start := time.Now()
	var err error
	defer func() { observeProvider(ctx, "geocode", "lookup", start, err) }()
	if strings.TrimSpace(address) == "" {
		err = fmt.Errorf("missing address")
		return models.GeocodeResult{}, err
	}
	// Normalize for cache key
	normalized := strings.TrimSpace(strings.ToLower(address))

	// Google Geocoding (primary)
	if c.googleMapsKey != "" {
		cacheKey := "google:" + normalized
		if cached, ok := c.geocodeCache.get(cacheKey); ok {
			return cached.(models.GeocodeResult), nil
		}
		query := url.Values{}
		query.Set("address", address)
		query.Set("key", c.googleMapsKey)
		endpoint := defaultString(c.googleMapsBaseURL, "https://maps.googleapis.com") + "/maps/api/geocode/json?" + query.Encode()
		resp, reqErr := c.httpClient.Get(endpoint)
		if reqErr == nil && resp.StatusCode < 300 {
			defer resp.Body.Close()
			var payload struct {
				Results []struct {
					FormattedAddress string `json:"formatted_address"`
					PlaceID          string `json:"place_id"`
					Geometry         struct {
						Location struct {
							Lat float64 `json:"lat"`
							Lng float64 `json:"lng"`
						} `json:"location"`
					} `json:"geometry"`
				} `json:"results"`
				Status string `json:"status"`
			}
			if decodeErr := json.NewDecoder(resp.Body).Decode(&payload); decodeErr == nil && payload.Status == "OK" && len(payload.Results) > 0 {
				result := models.GeocodeResult{
					Provider:          "google",
					NormalizedAddress: payload.Results[0].FormattedAddress,
					Latitude:          payload.Results[0].Geometry.Location.Lat,
					Longitude:         payload.Results[0].Geometry.Location.Lng,
					GooglePlaceID:     payload.Results[0].PlaceID,
					FormattedAddress:  payload.Results[0].FormattedAddress,
				}
				c.geocodeCache.set(cacheKey, result, 24*time.Hour)
				return result, nil
			}
		}
	}

	// Nominatim fallback with cache
	nomCacheKey := "nominatim:" + normalized
	if cached, ok := c.geocodeCache.get(nomCacheKey); ok {
		return cached.(models.GeocodeResult), nil
	}
	query := url.Values{}
	query.Set("q", address)
	query.Set("format", "jsonv2")
	query.Set("limit", "1")
	req, _ := http.NewRequestWithContext(ctx, http.MethodGet, defaultString(c.nominatimBaseURL, "https://nominatim.openstreetmap.org")+"/search?"+query.Encode(), nil)
	req.Header.Set("User-Agent", "NYCMetroStay/0.1")
	resp, reqErr := c.httpClient.Do(req)
	if reqErr != nil {
		err = reqErr
		return models.GeocodeResult{}, err
	}
	defer resp.Body.Close()
	var nomPayload []struct {
		DisplayName string `json:"display_name"`
		Lat         string `json:"lat"`
		Lon         string `json:"lon"`
	}
	if decodeErr := json.NewDecoder(resp.Body).Decode(&nomPayload); decodeErr != nil {
		err = decodeErr
		return models.GeocodeResult{}, err
	}
	if len(nomPayload) == 0 {
		err = fmt.Errorf("no geocode result")
		return models.GeocodeResult{}, err
	}
	result := models.GeocodeResult{
		Provider:          "nominatim",
		NormalizedAddress: nomPayload[0].DisplayName,
		Latitude:          asFloat(nomPayload[0].Lat),
		Longitude:         asFloat(nomPayload[0].Lon),
		FormattedAddress:  nomPayload[0].DisplayName,
		// No PlaceID from Nominatim
	}
	c.geocodeCache.set(nomCacheKey, result, 24*time.Hour)
	return result, nil
}

func (c *Clients) commute(ctx context.Context, store *data.Store, apartment *models.Apartment, prefs models.Scoring) (models.CommuteResult, error) {
	start := time.Now()
	var err error
	defer func() { observeProvider(ctx, "google_directions", "commute", start, err) }()
	lat := apartment.Latitude
	lon := apartment.Longitude
	clearRoute := func() {
		if store != nil && apartment != nil {
			_ = store.UpdateRoutePolyline(ctx, apartment.ID, nil)
			apartment.RoutePolylineJSON = ""
		}
	}
	if prefs.CommuteDestination == "" {
		clearRoute()
		err = fmt.Errorf("missing commute destination")
		return models.CommuteResult{}, err
	}
	if c.googleMapsKey == "" {
		clearRoute()
		err = fmt.Errorf("google directions unavailable")
		return models.CommuteResult{}, err
	}
	geocode, err := c.geocode(ctx, prefs.CommuteDestination)
	if err != nil {
		clearRoute()
		return models.CommuteResult{}, err
	}
	depart := nextWeekdayArrival(prefs.CommuteArriveByHour, prefs.CommuteArriveByMinute)
	query := url.Values{}
	query.Set("origin", fmt.Sprintf("%f,%f", lat, lon))
	query.Set("destination", fmt.Sprintf("%f,%f", geocode.Latitude, geocode.Longitude))
	query.Set("mode", "transit")
	query.Set("arrival_time", fmt.Sprintf("%d", depart.Unix()))
	query.Set("key", c.googleMapsKey)
	resp, err := c.httpClient.Get(defaultString(c.googleMapsBaseURL, "https://maps.googleapis.com") + "/maps/api/directions/json?" + query.Encode())
	if err != nil {
		clearRoute()
		return models.CommuteResult{}, err
	}
	defer resp.Body.Close()
	var payload struct {
		Routes []struct {
			OverviewPolyline struct {
				Points string `json:"points"`
			} `json:"overview_polyline"`
			Legs []struct {
				Duration struct {
					Value int    `json:"value"`
					Text  string `json:"text"`
				} `json:"duration"`
				Distance struct {
					Value int    `json:"value"`
					Text  string `json:"text"`
				} `json:"distance"`
				Steps []struct{} `json:"steps"`
			} `json:"legs"`
		} `json:"routes"`
	}
	if decodeErr := json.NewDecoder(resp.Body).Decode(&payload); decodeErr != nil {
		err = decodeErr
		clearRoute()
		return models.CommuteResult{}, err
	}
	if len(payload.Routes) == 0 || len(payload.Routes[0].Legs) == 0 {
		clearRoute()
		err = fmt.Errorf("no route")
		return models.CommuteResult{}, err
	}
	route := payload.Routes[0]
	leg := route.Legs[0]
	polyline := models.RoutePolyline{
		Encoded:    route.OverviewPolyline.Points,
		Precision:  1,
		Duration:   leg.Duration.Value,
		Distance:   leg.Distance.Value,
		StepsCount: len(leg.Steps),
	}
	encoded, _ := json.Marshal(polyline)
	if store != nil && apartment != nil {
		if updateErr := store.UpdateRoutePolyline(ctx, apartment.ID, encoded); updateErr != nil {
			err = updateErr
			return models.CommuteResult{}, err
		}
		apartment.RoutePolylineJSON = string(encoded)
	}
	return models.CommuteResult{Provider: "google_directions", Minutes: int(math.Round(float64(leg.Duration.Value) / 60.0)), Summary: leg.Duration.Text}, nil
}

func (c *Clients) subwayScoring(ctx context.Context, store *data.Store, apartment *models.Apartment, lat, lon float64) (models.SubwayScoringResult, error) {
	query := `[out:json][timeout:20];(node["station"="subway"](around:1800,` + fmt.Sprintf("%f,%f", lat, lon) + `);node["railway"="station"]["subway"="yes"](around:1800,` + fmt.Sprintf("%f,%f", lat, lon) + `););out tags center;`
	elements, err := c.overpass(ctx, query, 1*time.Hour)
	if err != nil {
		return models.SubwayScoringResult{}, err
	}
	if len(elements) == 0 {
		return models.SubwayScoringResult{}, fmt.Errorf("no subway stations")
	}
	points := collectSubwayPoints(apartment.ID, lat, lon, elements, retainedPOICategoryLimit)
	if err := persistPOIPoints(ctx, store, apartment.ID, points); err != nil {
		return models.SubwayScoringResult{}, err
	}
	candidates := make([]candidate, 0, len(elements))
	for idx, element := range elements {
		candidates = append(candidates, candidate{
			Identifier: fmt.Sprintf("subway-%d", idx),
			Name:       firstNonEmpty(element.Tags["name"], "Subway station"),
			Latitude:   element.Lat,
			Longitude:  element.Lon,
			Distance:   float64(haversineMinutes(lat, lon, element.Lat, element.Lon)),
			Lines:      parseLines(element.Tags),
		})
	}
	routed, err := c.routeTopCandidates(ctx, lat, lon, candidates, routeCandidateLimit)
	if err != nil {
		return models.SubwayScoringResult{}, err
	}
	best := routed[0].RouteMinutes
	lineSet := map[string]struct{}{}
	for _, item := range routed {
		if item.RouteMinutes <= 10 {
			for _, line := range item.Lines {
				lineSet[line] = struct{}{}
			}
		}
	}
	if len(lineSet) == 0 {
		for _, line := range routed[0].Lines {
			lineSet[line] = struct{}{}
		}
	}
	return models.SubwayScoringResult{Provider: "route-based", Candidates: toRoutedCandidates(routed), NearestMinutes: best, NearbyLines: len(lineSet), Summary: "Route-based top-candidate subway lookup"}, nil
}

func (c *Clients) poiDisplay(ctx context.Context, store *data.Store, apartment *models.Apartment, lat, lon, radius float64) (models.POIDisplayResult, error) {
	meters := int(radius * 1609.34)
	query := fmt.Sprintf(`[out:json][timeout:25];(
		node(around:%d,%f,%f)[shop];
		node(around:%d,%f,%f)[amenity];
		node(around:%d,%f,%f)[tourism];
		node(around:%d,%f,%f)[leisure];
		node(around:%d,%f,%f)[sport];
		node(around:%d,%f,%f)[aeroway];
		node(around:%d,%f,%f)[railway=station];
		node(around:%d,%f,%f)[public_transport=stop_position];
		node(around:%d,%f,%f)[highway=bus_stop];
		way(around:%d,%f,%f)[shop];
		way(around:%d,%f,%f)[amenity];
		way(around:%d,%f,%f)[tourism];
		way(around:%d,%f,%f)[leisure];
		way(around:%d,%f,%f)[sport];
		way(around:%d,%f,%f)[aeroway];
	);out tags center;`, meters, lat, lon, meters, lat, lon, meters, lat, lon, meters, lat, lon, meters, lat, lon, meters, lat, lon, meters, lat, lon, meters, lat, lon, meters, lat, lon, meters, lat, lon, meters, lat, lon, meters, lat, lon, meters, lat, lon, meters, lat, lon, meters, lat, lon)
	elements, err := c.overpass(ctx, query, 5*time.Minute)
	if err != nil {
		return models.POIDisplayResult{}, err
	}
	result := models.POIDisplayResult{Provider: "overpass", RadiusMiles: radius, Counts: map[string]int{}, NearestMinutes: map[string]int{}}
	for _, element := range elements {
		category := classifyPOI(element.Tags)
		if category == "" {
			continue
		}
		result.Counts[category]++
		minutes := haversineMinutes(lat, lon, element.Lat, element.Lon)
		if current, ok := result.NearestMinutes[category]; !ok || minutes < current {
			result.NearestMinutes[category] = minutes
		}
	}
	points := collectPOIPoints(apartment.ID, lat, lon, elements, retainedPOICategoryLimit, nil)

	// Resolve Place IDs for POIs with real OSM names (skip generic category fallbacks)
	categoryFallbacks := []string{"Restaurant", "Coffee", "Bar", "Gym", "Park", "Shopping", "Grocery", "Bodega", "Pharmacy", "Tennis", "Library", "Airport", "Museum", "Bookstore"}
	for i := range points {
		poi := &points[i]
		// Only resolve when Overpass name tag is non-empty and no cached Place ID
		if poi.Name == "" {
			continue
		}
		// Skip transit POIs — no useful Google Places business pages
		if !shouldResolvePlaceID(*poi) {
			continue
		}
		// Check if name came from Overpass (not a category fallback)
		if slices.Contains(categoryFallbacks, poi.Name) {
			continue
		}
		// Check existing cached Place IDs from prior refresh
		if existingPoints, getErr := store.GetPOIPoints(ctx, apartment.ID); getErr == nil {
			for _, existing := range existingPoints {
				if existing.OSMID == poi.OSMID && existing.GooglePlaceID != "" {
					poi.GooglePlaceID = existing.GooglePlaceID
					break
				}
			}
		}
		if poi.GooglePlaceID != "" {
			continue
		}
		// Resolve via Find Place API
		if placeID, resolveErr := c.resolvePlaceID(ctx, poi.Name, poi.Latitude, poi.Longitude); resolveErr == nil && placeID != "" {
			poi.GooglePlaceID = placeID
			time.Sleep(100 * time.Millisecond) // rate limit compliance
		}
	}

	if err := persistPOIPoints(ctx, store, apartment.ID, points); err != nil {
		return models.POIDisplayResult{}, err
	}
	return result, nil
}

func (c *Clients) poiScoring(ctx context.Context, lat, lon float64) (models.POIScoringResult, error) {
	meters := int(math.Round(scoringCandidateRadiusMiles * 1609.34))
	query := fmt.Sprintf(`[out:json][timeout:25];(
		node(around:%d,%f,%f)[shop];
		node(around:%d,%f,%f)[amenity];
		way(around:%d,%f,%f)[shop];
		way(around:%d,%f,%f)[amenity];
	);out tags center;`, meters, lat, lon, meters, lat, lon, meters, lat, lon, meters, lat, lon)
	elements, err := c.overpass(ctx, query, 5*time.Minute)
	if err != nil {
		return models.POIScoringResult{}, err
	}
	var groceryCandidates []candidate
	var pharmacyCandidates []candidate
	essentialsNearbyCount := 0
	for idx, element := range elements {
		category := classifyPOI(element.Tags)
		if category != "grocery" && category != "pharmacy" {
			continue
		}
		distance := float64(haversineMinutes(lat, lon, element.Lat, element.Lon))
		if distance <= (scoringRedundancyRadiusMiles/4.8)*60 {
			essentialsNearbyCount++
		}
		cand := candidate{Identifier: fmt.Sprintf("%s-%d", category, idx), Name: firstNonEmpty(element.Tags["name"], strings.ToUpper(category[:1])+category[1:]), Latitude: element.Lat, Longitude: element.Lon, Distance: distance}
		if category == "grocery" {
			groceryCandidates = append(groceryCandidates, cand)
		} else {
			pharmacyCandidates = append(pharmacyCandidates, cand)
		}
	}
	groceryRouted, _ := c.routeTopCandidates(ctx, lat, lon, groceryCandidates, routeCandidateLimit)
	pharmacyRouted, _ := c.routeTopCandidates(ctx, lat, lon, pharmacyCandidates, routeCandidateLimit)
	nearest := map[string]int{}
	if len(groceryRouted) > 0 {
		nearest["grocery"] = groceryRouted[0].RouteMinutes
	}
	if len(pharmacyRouted) > 0 {
		nearest["pharmacy"] = pharmacyRouted[0].RouteMinutes
	}
	return models.POIScoringResult{Provider: "route-based", CandidateRadiusMiles: scoringCandidateRadiusMiles, RedundancyRadiusMiles: scoringRedundancyRadiusMiles, GroceryCandidates: toRoutedCandidates(groceryRouted), PharmacyCandidates: toRoutedCandidates(pharmacyRouted), NearestMinutes: nearest, EssentialsNearbyCount: essentialsNearbyCount}, nil
}

type osmElement struct {
	ID   int64
	Lat  float64
	Lon  float64
	Type string
	Tags map[string]string
}

func collectPOIPoints(apartmentID int64, lat, lon float64, elements []osmElement, limit int, categoryFilter func(string) bool) []models.POIPoint {
	grouped := map[string][]models.POIPoint{}
	for _, element := range elements {
		category := classifyPOI(element.Tags)
		if category == "" {
			continue
		}
		if categoryFilter != nil && !categoryFilter(category) {
			continue
		}
		point := models.POIPoint{
			ApartmentID: apartmentID,
			Name:        firstNonEmpty(element.Tags["name"], titleCaseWord(category)),
			Type:        category,
			Latitude:    element.Lat,
			Longitude:   element.Lon,
			DistanceM:   distanceMeters(lat, lon, element.Lat, element.Lon),
			OSMID:       element.ID,
			OSMType:     element.Type,
		}
		grouped[category] = append(grouped[category], point)
	}
	result := make([]models.POIPoint, 0)
	for _, points := range grouped {
		sort.Slice(points, func(i, j int) bool {
			if points[i].DistanceM == points[j].DistanceM {
				return points[i].OSMID < points[j].OSMID
			}
			return points[i].DistanceM < points[j].DistanceM
		})
		if limit > 0 && len(points) > limit {
			points = points[:limit]
		}
		result = append(result, points...)
	}
	sort.Slice(result, func(i, j int) bool {
		if result[i].Type == result[j].Type {
			if result[i].DistanceM == result[j].DistanceM {
				return result[i].OSMID < result[j].OSMID
			}
			return result[i].DistanceM < result[j].DistanceM
		}
		return result[i].Type < result[j].Type
	})
	return result
}

func persistPOIPoints(ctx context.Context, store *data.Store, apartmentID int64, points []models.POIPoint) error {
	if store == nil {
		return nil
	}
	return store.InsertPOIPoints(ctx, apartmentID, points)
}

func collectSubwayPoints(apartmentID int64, lat, lon float64, elements []osmElement, limit int) []models.POIPoint {
	points := make([]models.POIPoint, 0, len(elements))
	for _, element := range elements {
		points = append(points, models.POIPoint{
			ApartmentID: apartmentID,
			Name:        firstNonEmpty(element.Tags["name"], "Subway station"),
			Type:        "subway",
			Latitude:    element.Lat,
			Longitude:   element.Lon,
			DistanceM:   distanceMeters(lat, lon, element.Lat, element.Lon),
			OSMID:       element.ID,
		})
	}
	sort.Slice(points, func(i, j int) bool {
		if points[i].DistanceM == points[j].DistanceM {
			return points[i].OSMID < points[j].OSMID
		}
		return points[i].DistanceM < points[j].DistanceM
	})
	if limit > 0 && len(points) > limit {
		points = points[:limit]
	}
	return points
}

func (c *Clients) overpass(ctx context.Context, query string, ttl time.Duration) ([]osmElement, error) {
	// Check cache first
	if cached, ok := c.overpassCache.get(query); ok {
		return cached.([]osmElement), nil
	}

	start := time.Now()
	var err error
	defer func() { observeProvider(ctx, "overpass", "query", start, err) }()

	requestBody := "data=" + url.QueryEscape(query)
	req, reqErr := http.NewRequestWithContext(ctx, http.MethodPost, defaultString(c.overpassBaseURL, "https://overpass-api.de")+"/api/interpreter", bytes.NewBufferString(requestBody))
	if reqErr != nil {
		err = reqErr
		return nil, err
	}
	req.Header.Set("Accept", "application/json")
	req.Header.Set("User-Agent", "NYCMetroStay/0.1")
	resp, doErr := c.httpClient.Do(req)
	if doErr != nil {
		err = doErr
		return nil, err
	}
	defer resp.Body.Close()
	body, readErr := io.ReadAll(resp.Body)
	if readErr != nil {
		err = readErr
		return nil, err
	}
	if resp.StatusCode >= 300 {
		err = fmt.Errorf("overpass status %d", resp.StatusCode)
		return nil, err
	}

	// Parse with paulmach/osm
	var osmData osm.OSM
	if unmarshalErr := json.Unmarshal(body, &osmData); unmarshalErr != nil {
		err = unmarshalErr
		return nil, err
	}

	// Convert osm types to flat element slice for callers
	elements := make([]osmElement, 0, len(osmData.Nodes)+len(osmData.Ways))
	for _, n := range osmData.Nodes {
		elements = append(elements, osmElement{
			ID:   int64(n.ID),
			Lat:  n.Lat,
			Lon:  n.Lon,
			Type: "node",
			Tags: n.Tags.Map(),
		})
	}
	// Extract way centers from raw JSON (osm.Way doesn't carry center)
	type rawElement struct {
		Center *struct {
			Lat float64 `json:"lat"`
			Lon float64 `json:"lon"`
		} `json:"center,omitempty"`
		Tags map[string]string `json:"tags"`
	}
	var raw struct {
		Elements []struct {
			Type string `json:"type"`
			ID   int64  `json:"id"`
			rawElement
		} `json:"elements"`
	}
	if rawErr := json.Unmarshal(body, &raw); rawErr == nil {
		for _, e := range raw.Elements {
			if e.Type == "way" && e.Center != nil {
				elements = append(elements, osmElement{
					ID:   e.ID,
					Lat:  e.Center.Lat,
					Lon:  e.Center.Lon,
					Type: e.Type,
					Tags: e.Tags,
				})
			}
		}
	}

	// Cache the result
	c.overpassCache.set(query, elements, ttl)

	return elements, nil
}

func classifyPOI(tags map[string]string) string {
	shop := tags["shop"]
	amenity := tags["amenity"]
	tourism := tags["tourism"]
	leisure := tags["leisure"]
	sport := tags["sport"]
	aeroway := tags["aeroway"]
	railway := tags["railway"]
	highway := tags["highway"]
	publicTransport := tags["public_transport"]
	switch {
	case railway == "station" && tags["station"] == "subway":
		return "subway"
	case railway == "station":
		return "train"
	case publicTransport == "stop_position":
		return "bus"
	case highway == "bus_stop":
		return "bus"
	case shop == "supermarket" || shop == "grocery":
		return "grocery"
	case shop == "convenience":
		return "bodega"
	case amenity == "pharmacy":
		return "pharmacy"
	case amenity == "restaurant" || amenity == "fast_food":
		return "restaurant"
	case amenity == "cafe":
		return "coffee"
	case amenity == "bar":
		return "bar"
	case leisure == "fitness_centre" || leisure == "sports_centre" || amenity == "gym":
		return "gym"
	case leisure == "park":
		return "park"
	case sport == "tennis":
		return "tennis"
	case amenity == "library":
		return "library"
	case aeroway == "aerodrome":
		return "airport"
	case tourism == "museum":
		return "museum"
	case shop == "books":
		return "bookstore"
	case shop != "" && shop != "supermarket" && shop != "grocery" && shop != "convenience" && shop != "books":
		return "shopping"
	default:
		return ""
	}
}

func shouldResolvePlaceID(poi models.POIPoint) bool {
	// Skip transit POIs — no useful Google Places business pages
	return poi.Type != "subway" && poi.Type != "train" && poi.Type != "bus"
}

func parseLineCount(tags map[string]string) int {
	lines := parseLines(tags)
	if len(lines) > 0 {
		return len(lines)
	}
	return 1
}

func parseLines(tags map[string]string) []string {
	set := map[string]struct{}{}
	for _, key := range []string{"route_ref", "ref", "lines"} {
		if value := strings.TrimSpace(tags[key]); value != "" {
			parts := strings.FieldsFunc(value, func(r rune) bool { return r == ',' || r == ';' || r == ' ' || r == '/' })
			for _, part := range parts {
				part = strings.TrimSpace(part)
				if part != "" {
					set[part] = struct{}{}
				}
			}
		}
	}
	lines := make([]string, 0, len(set))
	for line := range set {
		lines = append(lines, line)
	}
	sort.Strings(lines)
	return lines
}

func haversineMinutes(lat1, lon1, lat2, lon2 float64) int {
	const earth = 6371.0
	dLat := radians(lat2 - lat1)
	dLon := radians(lon2 - lon1)
	a := math.Sin(dLat/2)*math.Sin(dLat/2) + math.Cos(radians(lat1))*math.Cos(radians(lat2))*math.Sin(dLon/2)*math.Sin(dLon/2)
	c := 2 * math.Atan2(math.Sqrt(a), math.Sqrt(1-a))
	km := earth * c
	return int(math.Round((km / 4.8) * 60))
}

func radians(v float64) float64 { return v * math.Pi / 180 }

func distanceMeters(lat1, lon1, lat2, lon2 float64) float64 {
	const earthMeters = 6371000.0
	dLat := radians(lat2 - lat1)
	dLon := radians(lon2 - lon1)
	a := math.Sin(dLat/2)*math.Sin(dLat/2) + math.Cos(radians(lat1))*math.Cos(radians(lat2))*math.Sin(dLon/2)*math.Sin(dLon/2)
	c := 2 * math.Atan2(math.Sqrt(a), math.Sqrt(1-a))
	return earthMeters * c
}

func titleCaseWord(value string) string {
	value = strings.TrimSpace(strings.ToLower(value))
	if value == "" {
		return ""
	}
	runes := []rune(value)
	runes[0] = []rune(strings.ToUpper(string(runes[0])))[0]
	return string(runes)
}

type candidate struct {
	Identifier   string
	Name         string
	Latitude     float64
	Longitude    float64
	Distance     float64
	Lines        []string
	RouteMinutes int
}

func (c *Clients) routeTopCandidates(ctx context.Context, originLat, originLon float64, candidates []candidate, limit int) ([]candidate, error) {
	return routeTopCandidatesWith(candidates, limit, func(candidate candidate) (int, error) {
		return c.routeWalkingMinutes(ctx, originLat, originLon, candidate.Latitude, candidate.Longitude)
	})
}

func routeTopCandidatesWith(candidates []candidate, limit int, route func(candidate) (int, error)) ([]candidate, error) {
	if len(candidates) == 0 {
		return nil, fmt.Errorf("no candidates")
	}
	sort.Slice(candidates, func(i, j int) bool { return candidates[i].Distance < candidates[j].Distance })
	if limit > len(candidates) {
		limit = len(candidates)
	}
	routed := make([]candidate, 0, limit)
	for _, candidate := range candidates[:limit] {
		minutes, err := route(candidate)
		if err != nil {
			continue
		}
		candidate.RouteMinutes = minutes
		routed = append(routed, candidate)
	}
	if len(routed) == 0 {
		return nil, fmt.Errorf("no routed candidates")
	}
	sort.Slice(routed, func(i, j int) bool { return routed[i].RouteMinutes < routed[j].RouteMinutes })
	return routed, nil
}

func (c *Clients) routeWalkingMinutes(ctx context.Context, originLat, originLon, destinationLat, destinationLon float64) (int, error) {
	start := time.Now()
	var err error
	defer func() {
		if err != nil {
			observeProvider(ctx, "routing", "walk_route", start, err)
		}
	}()
	if c.openRouteServiceKey != "" {
		body := map[string]any{"coordinates": [][]float64{{originLon, originLat}, {destinationLon, destinationLat}}}
		encoded, _ := json.Marshal(body)
		req, reqErr := http.NewRequestWithContext(ctx, http.MethodPost, defaultString(c.openRouteBaseURL, "https://api.openrouteservice.org")+"/v2/directions/foot-walking/json", bytes.NewReader(encoded))
		if reqErr == nil {
			req.Header.Set("Authorization", c.openRouteServiceKey)
			req.Header.Set("Content-Type", "application/json")
			resp, respErr := c.httpClient.Do(req)
			if respErr == nil {
				defer resp.Body.Close()
				if resp.StatusCode < 300 {
					var payload struct {
						Routes []struct {
							Summary struct {
								Duration float64 `json:"duration"`
							} `json:"summary"`
						} `json:"routes"`
					}
					if decodeErr := json.NewDecoder(resp.Body).Decode(&payload); decodeErr == nil && len(payload.Routes) > 0 {
						observeProvider(ctx, "openrouteservice", "walk_route", start, nil)
						return int(math.Round(payload.Routes[0].Summary.Duration / 60)), nil
					}
				}
			}
		}
	}
	query := fmt.Sprintf(defaultString(c.osrmBaseURL, "https://router.project-osrm.org")+"/route/v1/foot/%f,%f;%f,%f?overview=false", originLon, originLat, destinationLon, destinationLat)
	req, reqErr := http.NewRequestWithContext(ctx, http.MethodGet, query, nil)
	if reqErr != nil {
		err = reqErr
		return 0, err
	}
	resp, respErr := c.httpClient.Do(req)
	if respErr != nil {
		err = respErr
		return 0, err
	}
	defer resp.Body.Close()
	var payload struct {
		Routes []struct {
			Duration float64 `json:"duration"`
		} `json:"routes"`
	}
	if decodeErr := json.NewDecoder(resp.Body).Decode(&payload); decodeErr != nil {
		err = decodeErr
		return 0, err
	}
	if len(payload.Routes) == 0 {
		err = fmt.Errorf("no walking route")
		return 0, err
	}
	observeProvider(ctx, "osrm", "walk_route", start, nil)
	return int(math.Round(payload.Routes[0].Duration / 60)), nil
}

func toRoutedCandidates(values []candidate) []models.RoutedCandidate {
	result := make([]models.RoutedCandidate, 0, len(values))
	for _, item := range values {
		result = append(result, models.RoutedCandidate{
			Name:         item.Name,
			Identifier:   item.Identifier,
			Latitude:     item.Latitude,
			Longitude:    item.Longitude,
			DistanceRank: item.Distance,
			RouteMinutes: item.RouteMinutes,
			Lines:        item.Lines,
		})
	}
	return result
}

func firstNonEmpty(values ...string) string {
	for _, value := range values {
		if strings.TrimSpace(value) != "" {
			return value
		}
	}
	return ""
}

func coordinatesChanged(previousLat, previousLon, nextLat, nextLon float64) bool {
	return math.Abs(previousLat-nextLat) > 0.00001 || math.Abs(previousLon-nextLon) > 0.00001
}

func mustJSON(value any) string {
	encoded, _ := json.Marshal(value)
	return string(encoded)
}

func nextWeekdayArrival(hour, minute int) time.Time {
	now := time.Now().Add(24 * time.Hour)
	for now.Weekday() == time.Saturday || now.Weekday() == time.Sunday {
		now = now.Add(24 * time.Hour)
	}
	return time.Date(now.Year(), now.Month(), now.Day(), hour, minute, 0, 0, now.Location())
}

func asString(value any) string {
	switch typed := value.(type) {
	case string:
		return typed
	case fmt.Stringer:
		return typed.String()
	default:
		return fmt.Sprintf("%v", value)
	}
}

func asFloat(value any) float64 {
	switch typed := value.(type) {
	case float64:
		return typed
	case float32:
		return float64(typed)
	case int:
		return float64(typed)
	case int64:
		return float64(typed)
	case string:
		var out float64
		fmt.Sscan(typed, &out)
		return out
	default:
		return 0
	}
}

func observeProvider(ctx context.Context, provider, operation string, start time.Time, err error) {
	status := "ok"
	if err != nil {
		status = "error"
		writeProviderLog(providerLogEvent{
			Level:      "error",
			Component:  "integrations",
			Operation:  operation,
			RequestID:  requestIDFromContext(ctx),
			Provider:   provider,
			Status:     status,
			DurationMS: time.Since(start).Milliseconds(),
			Error:      err.Error(),
		})
	}
	labels := prometheus.Labels{"operation": operation, "provider": provider, "status": status}
	metrics.ProviderCallsTotal.With(labels).Inc()
	metrics.ProviderCallDuration.With(labels).Observe(time.Since(start).Seconds())
}

func requestIDFromContext(ctx context.Context) string {
	value := ctx.Value(requestIDContextKey)
	if text, ok := value.(string); ok {
		return text
	}
	return ""
}

func writeProviderLog(entry providerLogEvent) {
	encoded, err := json.Marshal(entry)
	if err != nil {
		return
	}
	_, _ = os.Stdout.Write(append(encoded, '\n'))
}

// normalizeRentCastAddress strips unit number suffixes (everything from "#" onward)
// to match RentCast's expected "Street, City, State, Zip" address format.
// Existing city/state/zip components are preserved as-is.
func normalizeRentCastAddress(address string) string {
	s := strings.TrimSpace(address)
	if idx := strings.Index(s, "#"); idx >= 0 {
		s = strings.TrimSpace(s[:idx])
	}
	return strings.TrimRight(s, ", ")
}
