package app

import (
	"net/url"
	"strings"

	"nycmetrostay/backend/internal/models"
)

type listingSource struct {
	name string
	id   string
}

func applyListingSourceFromURL(apartment *models.Apartment) {
	source, ok := inferListingSourceFromURL(apartment.ListingURL)
	if !ok {
		apartment.SourceName = ""
		apartment.SourceListingID = ""
		return
	}

	apartment.SourceName = source.name
	apartment.SourceListingID = source.id
}

func inferListingSourceFromURL(rawURL string) (listingSource, bool) {
	parsed, err := url.Parse(strings.TrimSpace(rawURL))
	if err != nil {
		return listingSource{}, false
	}

	host := strings.ToLower(parsed.Hostname())
	if host == "" {
		return listingSource{}, false
	}

	token, ok := listingTokenFromPath(parsed.Path)
	if !ok {
		return listingSource{}, false
	}

	switch {
	case hostMatches(host, "streeteasy.com"):
		return listingSource{name: "StreetEasy", id: "SE-" + token}, true
	case hostMatches(host, "zillow.com"):
		return listingSource{name: "Zillow", id: "ZI-" + token}, true
	case hostMatches(host, "renthop.com"):
		return listingSource{name: "RentHop", id: "RH-" + token}, true
	default:
		return listingSource{}, false
	}
}

func hostMatches(host, domain string) bool {
	return host == domain || strings.HasSuffix(host, "."+domain)
}

func listingTokenFromPath(path string) (string, bool) {
	segments := strings.FieldsFunc(strings.Trim(path, "/"), func(r rune) bool {
		return r == '/'
	})
	if len(segments) == 0 {
		return "", false
	}

	token := sanitizeListingToken(segments[len(segments)-1])
	if token == "" {
		return "", false
	}

	return token, true
}

func sanitizeListingToken(token string) string {
	token = strings.TrimSpace(strings.ToUpper(token))
	if token == "" {
		return ""
	}

	var builder strings.Builder
	lastWasDash := false
	for _, r := range token {
		switch {
		case r >= 'A' && r <= 'Z', r >= '0' && r <= '9':
			builder.WriteRune(r)
			lastWasDash = false
		default:
			if builder.Len() > 0 && !lastWasDash {
				builder.WriteByte('-')
				lastWasDash = true
			}
		}
	}

	return strings.Trim(builder.String(), "-")
}
