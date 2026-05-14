package integrations

import (
	"context"
	"encoding/json"
	"fmt"
	"net/http"
	"net/url"
	"strconv"
	"strings"
	"time"

	"nycmetrostay/backend/internal/metrics"
	"nycmetrostay/backend/internal/models"
)

type rentcast struct {
	http    *http.Client
	apiKey  string
	baseURL string
	log     Logger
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

func (r *rentcast) fetchProperty(ctx context.Context, address string, lat, lon float64) (result models.VendorResult, propertyType string, err error) {
	start := time.Now()
	defer func() { r.log.LogProvider(ctx, ProviderRentCast, OpFetch, start, err) }()

	normalized := normalizeRentCastAddress(address)
	if r.apiKey == "" || strings.TrimSpace(normalized) == "" {
		err = fmt.Errorf("rentcast unavailable")
		return models.VendorResult{}, "", err
	}

	endpoint := defaultString(r.baseURL, "https://api.rentcast.io") + "/v1/properties"
	query := url.Values{}
	query.Set("address", normalized)
	query.Set("limit", "1")
	if lat != 0 && lon != 0 {
		query.Set("latitude", strconv.FormatFloat(lat, 'f', -1, 64))
		query.Set("longitude", strconv.FormatFloat(lon, 'f', -1, 64))
		query.Set("radius", "0.01")
	}

	req, reqErr := http.NewRequestWithContext(ctx, http.MethodGet, endpoint+"?"+query.Encode(), nil)
	if reqErr != nil {
		err = reqErr
		return models.VendorResult{}, "", err
	}
	req.Header.Set("X-Api-Key", r.apiKey)

	resp, respErr := r.http.Do(req)
	if respErr != nil {
		err = respErr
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
	result = models.VendorResult{Provider: "rentcast", SourceName: "RentCast", Confidence: models.ConfidenceMedium}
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
	propertyType = asString(item["propertyType"])

	status := "ok"
	if err != nil {
		status = "error"
	}
	metrics.RentCastAPICallsTotal.WithLabelValues("properties", status).Inc()

	return result, propertyType, nil
}

func (r *rentcast) fetchEstimate(ctx context.Context, address string, lat, lon float64, propertyType string, bedrooms, bathrooms, squareFootage float64) (rent float64, rentLow float64, rentHigh float64, subjBeds float64, subjBaths float64, subjSqft float64, subjType string, err error) {
	start := time.Now()
	defer func() { r.log.LogProvider(ctx, ProviderRentCast, OpFetch, start, err) }()

	normalized := normalizeRentCastAddress(address)
	if r.apiKey == "" || strings.TrimSpace(normalized) == "" {
		err = fmt.Errorf("rentcast avm unavailable")
		return 0, 0, 0, 0, 0, 0, "", err
	}

	endpoint := defaultString(r.baseURL, "https://api.rentcast.io") + "/v1/avm/rent/long-term"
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
	req.Header.Set("X-Api-Key", r.apiKey)

	resp, respErr := r.http.Do(req)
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

	status := "ok"
	if err != nil {
		status = "error"
	}
	metrics.RentCastAPICallsTotal.WithLabelValues("avm", status).Inc()

	return payload.Rent, payload.RentRangeLow, payload.RentRangeHigh, payload.SubjectProperty.Bedrooms, payload.SubjectProperty.Bathrooms, payload.SubjectProperty.SquareFootage, payload.SubjectProperty.PropertyType, nil
}
