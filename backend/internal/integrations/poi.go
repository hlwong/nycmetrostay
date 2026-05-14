package integrations

import (
	"context"
	"fmt"
	"math"
	"net/http"
	"slices"
	"sort"
	"strings"
	"time"

	"nycmetrostay/backend/internal/data"
	"nycmetrostay/backend/internal/models"
)

type poi struct {
	http     *http.Client
	overpass *overpass
	geocoder *geocoder
	log      Logger
}

func (p *poi) poiDisplay(ctx context.Context, store *data.Store, apartment *models.Apartment, lat, lon, radius float64) (result models.POIDisplayResult, err error) {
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
	elements, qErr := p.overpass.query(ctx, query, 5*time.Minute)
	if qErr != nil {
		err = qErr
		return models.POIDisplayResult{}, err
	}
	result = models.POIDisplayResult{Provider: "overpass", RadiusMiles: radius, Counts: map[string]int{}, NearestMinutes: map[string]int{}}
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

	categoryFallbacks := []string{"Restaurant", "Coffee", "Bar", "Gym", "Park", "Shopping", "Grocery", "Bodega", "Pharmacy", "Tennis", "Library", "Airport", "Museum", "Bookstore"}
	for i := range points {
		poi := &points[i]
		if poi.Name == "" {
			continue
		}
		if !shouldResolvePlaceID(*poi) {
			continue
		}
		if slices.Contains(categoryFallbacks, poi.Name) {
			continue
		}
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
		if placeID, resolveErr := p.geocoder.resolvePlaceID(ctx, poi.Name, poi.Latitude, poi.Longitude); resolveErr == nil && placeID != "" {
			poi.GooglePlaceID = placeID
			time.Sleep(100 * time.Millisecond)
		}
	}

	if pErr := persistPOIPoints(ctx, store, apartment.ID, points); pErr != nil {
		err = pErr
		return models.POIDisplayResult{}, err
	}
	return result, nil
}

func (p *poi) poiScoring(ctx context.Context, lat, lon float64) (result models.POIScoringResult, err error) {
	meters := int(math.Round(scoringCandidateRadiusMiles * 1609.34))
	query := fmt.Sprintf(`[out:json][timeout:25];(
		node(around:%d,%f,%f)[shop];
		node(around:%d,%f,%f)[amenity];
		way(around:%d,%f,%f)[shop];
		way(around:%d,%f,%f)[amenity];
	);out tags center;`, meters, lat, lon, meters, lat, lon, meters, lat, lon, meters, lat, lon)
	elements, qErr := p.overpass.query(ctx, query, 5*time.Minute)
	if qErr != nil {
		err = qErr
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
	groceryRouted, _ := routeTopCandidatesWith(groceryCandidates, routeCandidateLimit, func(c candidate) (int, error) {
		return haversineMinutes(lat, lon, c.Latitude, c.Longitude), nil
	})
	pharmacyRouted, _ := routeTopCandidatesWith(pharmacyCandidates, routeCandidateLimit, func(c candidate) (int, error) {
		return haversineMinutes(lat, lon, c.Latitude, c.Longitude), nil
	})
	nearest := map[string]int{}
	if len(groceryRouted) > 0 {
		nearest["grocery"] = groceryRouted[0].RouteMinutes
	}
	if len(pharmacyRouted) > 0 {
		nearest["pharmacy"] = pharmacyRouted[0].RouteMinutes
	}
	return models.POIScoringResult{Provider: "route-based", CandidateRadiusMiles: scoringCandidateRadiusMiles, RedundancyRadiusMiles: scoringRedundancyRadiusMiles, GroceryCandidates: toRoutedCandidates(groceryRouted), PharmacyCandidates: toRoutedCandidates(pharmacyRouted), NearestMinutes: nearest, EssentialsNearbyCount: essentialsNearbyCount}, nil
}

// --- POI helpers ---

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

const retainedPOICategoryLimit = 10
