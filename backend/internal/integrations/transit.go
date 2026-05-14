package integrations

import (
	"bytes"
	"context"
	"encoding/json"
	"fmt"
	"math"
	"net/http"
	"net/url"
	"sort"
	"strings"
	"time"

	"nycmetrostay/backend/internal/data"
	"nycmetrostay/backend/internal/models"
)

type transit struct {
	http             *http.Client
	overpass         *overpass
	geocoder         *geocoder
	googleKey        string
	googleBaseURL    string
	openRouteKey     string
	openRouteBaseURL string
	osrmBaseURL      string
	log              Logger
}

const (
	scoringCandidateRadiusMiles  = 1.0
	scoringRedundancyRadiusMiles = 0.5
	routeCandidateLimit          = 5
)

type candidate struct {
	Identifier   string
	Name         string
	Latitude     float64
	Longitude    float64
	Distance     float64
	Lines        []string
	RouteMinutes int
}

func (t *transit) commute(ctx context.Context, store *data.Store, apartment *models.Apartment, prefs models.Scoring) (result models.CommuteResult, err error) {
	start := time.Now()
	defer func() { t.log.LogProvider(ctx, ProviderCommute, OpFetch, start, err) }()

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
	if t.googleKey == "" {
		clearRoute()
		err = fmt.Errorf("google directions unavailable")
		return models.CommuteResult{}, err
	}
	geocode, geoErr := t.geocoder.geocode(ctx, prefs.CommuteDestination)
	if geoErr != nil {
		clearRoute()
		err = geoErr
		return models.CommuteResult{}, err
	}
	depart := nextWeekdayArrival(prefs.CommuteArriveByHour, prefs.CommuteArriveByMinute)
	query := url.Values{}
	query.Set("origin", fmt.Sprintf("%f,%f", lat, lon))
	query.Set("destination", fmt.Sprintf("%f,%f", geocode.Latitude, geocode.Longitude))
	query.Set("mode", "transit")
	query.Set("arrival_time", fmt.Sprintf("%d", depart.Unix()))
	query.Set("key", t.googleKey)
	resp, respErr := t.http.Get(defaultString(t.googleBaseURL, "https://maps.googleapis.com") + "/maps/api/directions/json?" + query.Encode())
	if respErr != nil {
		clearRoute()
		err = respErr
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

func (t *transit) subwayScoring(ctx context.Context, store *data.Store, apartment *models.Apartment, lat, lon float64) (result models.SubwayScoringResult, err error) {
	query := `[out:json][timeout:20];(node["station"="subway"](around:1800,` + fmt.Sprintf("%f,%f", lat, lon) + `);node["railway"="station"]["subway"="yes"](around:1800,` + fmt.Sprintf("%f,%f", lat, lon) + `););out tags center;`
	elements, qErr := t.overpass.query(ctx, query, 1*time.Hour)
	if qErr != nil {
		err = qErr
		return models.SubwayScoringResult{}, err
	}
	if len(elements) == 0 {
		err = fmt.Errorf("no subway stations")
		return models.SubwayScoringResult{}, err
	}
	points := collectSubwayPoints(apartment.ID, lat, lon, elements, retainedPOICategoryLimit)
	if pErr := persistPOIPoints(ctx, store, apartment.ID, points); pErr != nil {
		err = pErr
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
	routed, rErr := t.routeTopCandidates(ctx, lat, lon, candidates, routeCandidateLimit)
	if rErr != nil {
		err = rErr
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

func (t *transit) routeTopCandidates(ctx context.Context, originLat, originLon float64, candidates []candidate, limit int) (routed []candidate, err error) {
	return routeTopCandidatesWith(candidates, limit, func(candidate candidate) (int, error) {
		return t.routeWalkingMinutes(ctx, originLat, originLon, candidate.Latitude, candidate.Longitude)
	})
}

func (t *transit) routeWalkingMinutes(ctx context.Context, originLat, originLon, destinationLat, destinationLon float64) (minutes int, err error) {
	start := time.Now()
	defer func() {
		if err != nil {
			t.log.LogProvider(ctx, ProviderCommute, OpWalkingRoute, start, err)
		}
	}()
	if t.openRouteKey != "" {
		body := map[string]any{"coordinates": [][]float64{{originLon, originLat}, {destinationLon, destinationLat}}}
		encoded, _ := json.Marshal(body)
		req, reqErr := http.NewRequestWithContext(ctx, http.MethodPost, defaultString(t.openRouteBaseURL, "https://api.openrouteservice.org")+"/v2/directions/foot-walking/json", bytes.NewReader(encoded))
		if reqErr == nil {
			req.Header.Set("Authorization", t.openRouteKey)
			req.Header.Set("Content-Type", "application/json")
			resp, respErr := t.http.Do(req)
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
						t.log.LogProvider(ctx, ProviderCommute, OpWalkingRoute, start, nil)
						return int(math.Round(payload.Routes[0].Summary.Duration / 60)), nil
					}
				}
			}
		}
	}
	query := fmt.Sprintf(defaultString(t.osrmBaseURL, "https://router.project-osrm.org")+"/route/v1/foot/%f,%f;%f,%f?overview=false", originLon, originLat, destinationLon, destinationLat)
	req, reqErr := http.NewRequestWithContext(ctx, http.MethodGet, query, nil)
	if reqErr != nil {
		err = reqErr
		return 0, err
	}
	resp, respErr := t.http.Do(req)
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
	t.log.LogProvider(ctx, ProviderCommute, OpWalkingRoute, start, nil)
	return int(math.Round(payload.Routes[0].Duration / 60)), nil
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

func nextWeekdayArrival(hour, minute int) time.Time {
	now := time.Now().Add(24 * time.Hour)
	for now.Weekday() == time.Saturday || now.Weekday() == time.Sunday {
		now = now.Add(24 * time.Hour)
	}
	return time.Date(now.Year(), now.Month(), now.Day(), hour, minute, 0, 0, now.Location())
}
