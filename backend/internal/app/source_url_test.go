package app

import "testing"

func TestInferListingSourceFromURL(t *testing.T) {
	tests := []struct {
		name           string
		listingURL     string
		wantOK         bool
		wantSourceName string
		wantSourceID   string
	}{
		{
			name:           "StreetEasy",
			listingURL:     "https://streeteasy.com/building/mima-450-west-42nd-street-new_york/39k?featured=1",
			wantOK:         true,
			wantSourceName: "StreetEasy",
			wantSourceID:   "SE-39K",
		},
		{
			name:           "Zillow",
			listingURL:     "https://www.zillow.com/homedetails/123-Example-St-New-York-NY/12345_zpid/",
			wantOK:         true,
			wantSourceName: "Zillow",
			wantSourceID:   "ZI-12345-ZPID",
		},
		{
			name:           "RentHop",
			listingURL:     "https://www.renthop.com/listings/123-main-st/12a",
			wantOK:         true,
			wantSourceName: "RentHop",
			wantSourceID:   "RH-12A",
		},
		{
			name:       "unknown",
			listingURL: "https://example.com/listing/42",
			wantOK:     false,
		},
	}

	for _, tc := range tests {
		t.Run(tc.name, func(t *testing.T) {
			source, ok := inferListingSourceFromURL(tc.listingURL)
			if ok != tc.wantOK {
				t.Fatalf("expected ok=%t, got %t", tc.wantOK, ok)
			}
			if source.name != tc.wantSourceName {
				t.Fatalf("expected source name %q, got %q", tc.wantSourceName, source.name)
			}
			if source.id != tc.wantSourceID {
				t.Fatalf("expected source id %q, got %q", tc.wantSourceID, source.id)
			}
		})
	}
}
