package integrations

import (
	"bytes"
	"context"
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"net/url"
	"time"

	"github.com/paulmach/osm"
)

type overpass struct {
	http    *http.Client
	baseURL string
	log     Logger
}

type osmElement struct {
	ID   int64
	Lat  float64
	Lon  float64
	Type string
	Tags map[string]string
}

func (o *overpass) query(ctx context.Context, query string, ttl time.Duration) (elements []osmElement, err error) {
	start := time.Now()
	defer func() { o.log.LogProvider(ctx, ProviderOverpass, OpQuery, start, err) }()

	requestBody := "data=" + url.QueryEscape(query)
	req, reqErr := http.NewRequestWithContext(ctx, http.MethodPost, defaultString(o.baseURL, "https://overpass-api.de")+"/api/interpreter", bytes.NewBufferString(requestBody))
	if reqErr != nil {
		err = reqErr
		return nil, err
	}
	req.Header.Set("Accept", "application/json")
	req.Header.Set("User-Agent", "NYCMetroStay/0.1")
	resp, doErr := o.http.Do(req)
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
	elements = make([]osmElement, 0, len(osmData.Nodes)+len(osmData.Ways))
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

	return elements, nil
}
