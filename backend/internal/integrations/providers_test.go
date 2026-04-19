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
