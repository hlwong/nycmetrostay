package integrations

import (
	"context"
	"encoding/json"
	"fmt"
	"net/http"
	"net/url"
	"strings"
	"time"

	"nycmetrostay/backend/internal/models"
)

type geocoder struct {
	http             *http.Client
	googleKey        string
	googleBaseURL    string
	nominatimBaseURL string
	log              Logger
}

func (g *geocoder) resolvePlaceID(ctx context.Context, name string, lat, lon float64) (placeID string, err error) {
	start := time.Now()
	defer func() { g.log.LogProvider(ctx, ProviderGeocode, OpLookup, start, err) }()

	if g.googleKey == "" || strings.TrimSpace(name) == "" {
		err = fmt.Errorf("google places unavailable")
		return "", err
	}
	query := url.Values{}
	query.Set("input", name)
	query.Set("inputtype", "textquery")
	query.Set("locationbias", fmt.Sprintf("circle:500@%f,%f", lat, lon))
	query.Set("fields", "place_id")
	query.Set("key", g.googleKey)
	endpoint := defaultString(g.googleBaseURL, "https://maps.googleapis.com") + "/maps/api/place/findplacefromtext/json?" + query.Encode()
	resp, reqErr := g.http.Get(endpoint)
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

func (g *geocoder) geocode(ctx context.Context, address string) (result models.GeocodeResult, err error) {
	start := time.Now()
	defer func() { g.log.LogProvider(ctx, ProviderGeocode, OpLookup, start, err) }()

	if strings.TrimSpace(address) == "" {
		err = fmt.Errorf("missing address")
		return models.GeocodeResult{}, err
	}

	// Google Geocoding (primary)
	if g.googleKey != "" {
		query := url.Values{}
		query.Set("address", address)
		query.Set("key", g.googleKey)
		endpoint := defaultString(g.googleBaseURL, "https://maps.googleapis.com") + "/maps/api/geocode/json?" + query.Encode()
		resp, reqErr := g.http.Get(endpoint)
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
				result = models.GeocodeResult{
					Provider:          "google",
					NormalizedAddress: payload.Results[0].FormattedAddress,
					Latitude:          payload.Results[0].Geometry.Location.Lat,
					Longitude:         payload.Results[0].Geometry.Location.Lng,
					GooglePlaceID:     payload.Results[0].PlaceID,
					FormattedAddress:  payload.Results[0].FormattedAddress,
				}
				return result, nil
			}
		}
	}

	// Nominatim fallback
	query := url.Values{}
	query.Set("q", address)
	query.Set("format", "jsonv2")
	query.Set("limit", "1")
	req, _ := http.NewRequestWithContext(ctx, http.MethodGet, defaultString(g.nominatimBaseURL, "https://nominatim.openstreetmap.org")+"/search?"+query.Encode(), nil)
	req.Header.Set("User-Agent", "NYCMetroStay/0.1")
	resp, reqErr := g.http.Do(req)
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
	result = models.GeocodeResult{
		Provider:          "nominatim",
		NormalizedAddress: nomPayload[0].DisplayName,
		Latitude:          asFloat(nomPayload[0].Lat),
		Longitude:         asFloat(nomPayload[0].Lon),
		FormattedAddress:  nomPayload[0].DisplayName,
	}
	return result, nil
}
