// Package integrations provides HTTP clients for external API providers
// (RentCast, Google Maps, Nominatim, OSRM, OpenRoute, Overpass).
package integrations

import (
	"context"
	"crypto/tls"
	"encoding/json"
	"fmt"
	"math"
	"net/http"
	"os"
	"strconv"
	"strings"
	"time"

	"github.com/prometheus/client_golang/prometheus"

	"nycmetrostay/backend/internal/data"
	"nycmetrostay/backend/internal/metrics"
	"nycmetrostay/backend/internal/models"
)

// Logger receives observability events from provider HTTP calls.
type Logger interface {
	LogProvider(ctx context.Context, provider ProviderName, op Operation, start time.Time, err error)
}

// ProviderName identifies an external API provider.
type ProviderName string

const (
	ProviderRentCast ProviderName = "rentcast"
	ProviderGeocode  ProviderName = "geocode"
	ProviderCommute  ProviderName = "commute"
	ProviderSubway   ProviderName = "subway"
	ProviderPOI      ProviderName = "poi"
	ProviderOverpass ProviderName = "overpass"
)

// Operation describes the type of provider call.
type Operation string

const (
	OpFetch        Operation = "fetch"
	OpLookup       Operation = "lookup"
	OpQuery        Operation = "query"
	OpWalkingRoute Operation = "walking_route"
)

// Clients holds provider instances for all external API integrations.
type Clients struct {
	rentcast *rentcast
	overpass *overpass
	geocoder *geocoder
	transit  *transit
	poi      *poi

	rentCastEnabled bool
	log             Logger
}

func defaultString(val, fallback string) string {
	if val == "" {
		return fallback
	}
	return val
}

// getBaseURL returns baseURLs[idx] if idx is within bounds, otherwise "".
func getBaseURL(baseURLs []string, idx int) string {
	if idx < len(baseURLs) {
		return baseURLs[idx]
	}
	return ""
}

// defaultLogger implements Logger via the existing observeProvider/writeProviderLog path.
type defaultLogger struct{}

func (d *defaultLogger) LogProvider(ctx context.Context, provider ProviderName, op Operation, start time.Time, err error) {
	observeProvider(ctx, provider, op, start, err)
}

// NewClients is a convenience constructor that reads rentCastEnabled from
// the RENTCAST_ENRICHMENT_ENABLED environment variable.
func NewClients(httpClient *http.Client, googleMapsKey, openRouteServiceKey, rentCastKey string, baseURLs ...string) *Clients {
	enabled, _ := strconv.ParseBool(os.Getenv("RENTCAST_ENRICHMENT_ENABLED"))
	return NewClientsWithVendorPolicy(
		httpClient,
		googleMapsKey,
		openRouteServiceKey,
		rentCastKey,
		enabled,
		baseURLs...,
	)
}

// NewClientsWithVendorPolicy creates provider instances wired with the given
// API keys and HTTP client. rentCastEnabled controls whether vendor enrichment
// calls are allowed; when false, the RentCast provider is still constructed
// but its calls are skipped at the orchestrator level.
func NewClientsWithVendorPolicy(httpClient *http.Client, googleMapsKey, openRouteServiceKey, rentCastKey string, rentCastEnabled bool, baseURLs ...string) *Clients {
	if httpClient == nil {
		httpClient = &http.Client{
			Timeout: 20 * time.Second,
			Transport: &http.Transport{
				TLSClientConfig: &tls.Config{
					MinVersion: tls.VersionTLS12,
				},
				ForceAttemptHTTP2: false,
			},
		}
	}
	rentCastBaseURL := ""
	googleBaseURL := ""
	overpassBaseURL := ""
	openRouteBaseURL := ""
	osrmBaseURL := ""
	nominatimBaseURL := ""
	if len(baseURLs) > 5 {
		rentCastBaseURL = baseURLs[5]
	}
	if len(baseURLs) > 0 {
		googleBaseURL = baseURLs[0]
	}
	if len(baseURLs) > 1 {
		overpassBaseURL = baseURLs[1]
	}
	if len(baseURLs) > 2 {
		openRouteBaseURL = baseURLs[2]
	}
	if len(baseURLs) > 3 {
		osrmBaseURL = baseURLs[3]
	}
	if len(baseURLs) > 4 {
		nominatimBaseURL = baseURLs[4]
	}

	log := &defaultLogger{}
	geocoder := &geocoder{
		http:             httpClient,
		googleKey:        googleMapsKey,
		googleBaseURL:    defaultString(googleBaseURL, "https://maps.googleapis.com"),
		nominatimBaseURL: defaultString(nominatimBaseURL, "https://nominatim.openstreetmap.org"),
		log:              log,
	}
	overpass := &overpass{
		http:    httpClient,
		baseURL: defaultString(overpassBaseURL, "https://overpass-api.de/api/interpreter"),
		log:     log,
	}

	return &Clients{
		rentCastEnabled: rentCastEnabled,
		log:             log,
		rentcast: &rentcast{
			http:    httpClient,
			apiKey:  rentCastKey,
			baseURL: defaultString(rentCastBaseURL, "https://api.rentcast.io"),
			log:     log,
		},
		geocoder: geocoder,
		overpass: overpass,
		transit: &transit{
			http:             httpClient,
			overpass:         overpass,
			geocoder:         geocoder,
			googleKey:        googleMapsKey,
			googleBaseURL:    defaultString(googleBaseURL, "https://maps.googleapis.com"),
			openRouteKey:     openRouteServiceKey,
			openRouteBaseURL: defaultString(openRouteBaseURL, "https://api.openrouteservice.org"),
			osrmBaseURL:      defaultString(osrmBaseURL, "https://router.project-osrm.org"),
			log:              log,
		},
		poi: &poi{
			http:     httpClient,
			overpass: overpass,
			geocoder: geocoder,
			log:      log,
		},
	}
}

// Refresh orchestrates the sequential execution of provider refresh domains
// against an apartment, persisting results to the store.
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

	if domainSet[models.RefreshVendor] {
		if vendor, ok := cachedRentCastSuggestion(apartment); ok {
			apartment.VendorSuggestion = &vendor
			if strings.TrimSpace(apartment.VendorPayloadJSON) == "" {
				apartment.VendorPayloadJSON = mustJSON(vendor)
			}
		} else if !c.rentCastEnabled {
			failedDomains = append(failedDomains, string(models.RefreshVendor))
		} else if vendor, propertyType, err := c.rentcast.fetchProperty(ctx, apartment.AddressInput, apartment.Latitude, apartment.Longitude); err == nil {
			if rent, rentLow, rentHigh, subjBeds, subjBaths, subjSqft, subjType, avmErr := c.rentcast.fetchEstimate(ctx, apartment.AddressInput, apartment.Latitude, apartment.Longitude, propertyType, vendor.Bedrooms, vendor.Bathrooms, vendor.SquareFeet); avmErr == nil {
				vendor.Rent = rent
				vendor.RentRangeLow = rentLow
				vendor.RentRangeHigh = rentHigh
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
		if geocode, err := c.geocoder.geocode(ctx, apartment.AddressInput); err == nil {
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
		if commute, err := c.transit.commute(ctx, store, apartment, prefs); err == nil {
			apartment.CommutePayloadJSON = mustJSON(commute)
			apartment.CommuteRefreshedAt = &now
		} else {
			failedDomains = append(failedDomains, string(models.RefreshCommute))
		}
	}
	if domainSet[models.RefreshSubway] {
		if subway, err := c.transit.subwayScoring(ctx, store, apartment, apartment.Latitude, apartment.Longitude); err == nil {
			apartment.SubwayScoringPayloadJSON = mustJSON(subway)
			apartment.SubwayPayloadJSON = apartment.SubwayScoringPayloadJSON
			apartment.SubwayRefreshedAt = &now
		} else {
			failedDomains = append(failedDomains, string(models.RefreshSubway))
		}
	}
	if domainSet[models.RefreshPOI] {
		if scoringPOI, err := c.poi.poiScoring(ctx, apartment.Latitude, apartment.Longitude); err != nil {
			failedDomains = append(failedDomains, string(models.RefreshPOI))
		} else {
			apartment.POIScoringPayloadJSON = mustJSON(scoringPOI)
			apartment.POIScoringRefreshedAt = &now
		}
		if displayPOI, err := c.poi.poiDisplay(ctx, store, apartment, apartment.Latitude, apartment.Longitude, prefs.POIRadiusMiles); err != nil {
			failedDomains = append(failedDomains, string(models.RefreshPOI))
		} else {
			apartment.POIDisplayPayloadJSON = mustJSON(displayPOI)
			apartment.POIDisplayRefreshedAt = &now
			apartment.POIRefreshedAt = &now
		}
	}
	if refreshMapData && !domainSet[models.RefreshPOI] {
		if displayPOI, err := c.poi.poiDisplay(ctx, store, apartment, apartment.Latitude, apartment.Longitude, prefs.POIRadiusMiles); err != nil {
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

// --- Shared utilities ---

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

// --- Observability ---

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

func observeProvider(ctx context.Context, provider ProviderName, operation Operation, start time.Time, err error) {
	status := "ok"
	if err != nil {
		status = "error"
		writeProviderLog(providerLogEvent{
			Level:      "error",
			Component:  "integrations",
			Operation:  string(operation),
			RequestID:  requestIDFromContext(ctx),
			Provider:   string(provider),
			Status:     status,
			DurationMS: time.Since(start).Milliseconds(),
			Error:      err.Error(),
		})
	}
	labels := prometheus.Labels{"operation": string(operation), "provider": string(provider), "status": status}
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
