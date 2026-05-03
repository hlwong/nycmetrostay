package integrations

import "testing"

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
	elements := make([]overpassElement, 0, 21)
	for i := 0; i < 21; i++ {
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
	points := collectPOIPoints(7, 40.0, -73.0, elements, 20, nil)
	if len(points) != 20 {
		t.Fatalf("expected 20 retained poi points, got %d", len(points))
	}
	if points[0].Type != "coffee" {
		t.Fatalf("expected coffee category, got %q", points[0].Type)
	}
}

func TestCollectSubwayPointsCapsAndSorts(t *testing.T) {
	elements := []overpassElement{
		{ID: 3, Lat: 40.01, Lon: -73.0, Tags: map[string]string{"name": "Far"}},
		{ID: 1, Lat: 40.0001, Lon: -73.0, Tags: map[string]string{"name": "Near"}},
		{ID: 2, Lat: 40.005, Lon: -73.0, Tags: map[string]string{"name": "Middle"}},
	}
	points := collectSubwayPoints(9, 40.0, -73.0, elements, 2)
	if len(points) != 2 {
		t.Fatalf("expected 2 subway points, got %d", len(points))
	}
	if points[0].Name != "Near" {
		t.Fatalf("expected nearest subway first, got %q", points[0].Name)
	}
}
