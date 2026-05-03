package app

import (
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"log"
	"net/http"
	"sort"
	"strings"
	"time"

	"nycmetrostay/backend/internal/data"
	"nycmetrostay/backend/internal/integrations"
	"nycmetrostay/backend/internal/models"
	"nycmetrostay/backend/internal/scoring"
)

type Server struct {
	config  Config
	store   *data.Store
	clients *integrations.Clients
	http    *http.Server
}

func NewServer(cfg Config) (*http.Server, error) {
	store, err := data.Open(cfg.DatabasePath)
	if err != nil {
		return nil, err
	}
	srv := &Server{config: cfg, store: store, clients: integrations.NewClients(cfg.GeoapifyAPIKey, cfg.GoogleMapsAPIKey, cfg.OpenRouteServiceKey, cfg.RentCastAPIKey)}
	mux := http.NewServeMux()
	mux.HandleFunc("GET /api/apartments", srv.handleListApartments)
	mux.HandleFunc("GET /api/map-data", srv.handleGetMapData)
	mux.HandleFunc("POST /api/apartments", srv.handleCreateApartment)
	mux.HandleFunc("POST /api/apartments/refresh", srv.handleRefreshBatch)
	mux.HandleFunc("GET /api/apartments/{id}", srv.handleGetApartment)
	mux.HandleFunc("PATCH /api/apartments/{id}", srv.handleUpdateApartment)
	mux.HandleFunc("POST /api/apartments/{id}/refresh", srv.handleRefreshApartment)
	mux.HandleFunc("PATCH /api/apartments/{id}/review", srv.handleReviewApartment)
	mux.HandleFunc("GET /api/preferences", srv.handleGetPreferences)
	mux.HandleFunc("PUT /api/preferences", srv.handlePutPreferences)
	mux.HandleFunc("GET /api/healthz", func(w http.ResponseWriter, _ *http.Request) {
		jsonResponse(w, http.StatusOK, map[string]string{"status": "ok"})
	})
	handler := srv.withCORS(srv.withLogging(mux))
	srv.http = &http.Server{Addr: cfg.Address, Handler: handler, ReadHeaderTimeout: 10 * time.Second}
	return srv.http, nil
}

func (s *Server) withLogging(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		start := time.Now()
		next.ServeHTTP(w, r)
		log.Printf("%s %s %s", r.Method, r.URL.Path, time.Since(start))
	})
}

func (s *Server) withCORS(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Access-Control-Allow-Origin", s.config.FrontendOrigin)
		w.Header().Set("Access-Control-Allow-Headers", "Content-Type")
		w.Header().Set("Access-Control-Allow-Methods", "GET,POST,PATCH,PUT,OPTIONS")
		if r.Method == http.MethodOptions {
			w.WriteHeader(http.StatusNoContent)
			return
		}
		next.ServeHTTP(w, r)
	})
}

func (s *Server) handleGetPreferences(w http.ResponseWriter, r *http.Request) {
	prefs, err := s.store.GetPreferences(r.Context())
	if err != nil {
		internalError(w, err)
		return
	}
	jsonResponse(w, http.StatusOK, prefs)
}

func (s *Server) handlePutPreferences(w http.ResponseWriter, r *http.Request) {
	previousPrefs, err := s.store.GetPreferences(r.Context())
	if err != nil {
		internalError(w, err)
		return
	}
	prefs := models.DefaultPreferences()
	if err := json.NewDecoder(r.Body).Decode(&prefs); err != nil {
		badRequest(w, err)
		return
	}
	if err := s.store.SavePreferences(r.Context(), prefs); err != nil {
		internalError(w, err)
		return
	}
	if err := s.recomputeAll(r.Context(), previousPrefs, prefs); err != nil {
		internalError(w, err)
		return
	}
	jsonResponse(w, http.StatusOK, prefs)
}

func (s *Server) handleGetMapData(w http.ResponseWriter, r *http.Request) {
	data, err := s.store.GetMapData(r.Context())
	if err != nil {
		internalError(w, err)
		return
	}
	jsonResponse(w, http.StatusOK, data)
}

func (s *Server) handleCreateApartment(w http.ResponseWriter, r *http.Request) {
	var req models.ApartmentCreateRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		badRequest(w, err)
		return
	}
	if strings.TrimSpace(req.AddressInput) == "" {
		badRequest(w, errors.New("addressInput is required"))
		return
	}
	prefs, err := s.store.GetPreferences(r.Context())
	if err != nil {
		internalError(w, err)
		return
	}
	apartment := models.Apartment{
		AddressInput:   req.AddressInput,
		ListingURL:     req.ListingURL,
		Elevator:       models.FeatureUnknown,
		Laundry:        models.LaundryUnknown,
		Doorman:        models.FeatureUnknown,
		LiveInSuper:    models.FeatureUnknown,
		Dishwasher:     models.FeatureUnknown,
		WorkflowStatus: models.WorkflowNew,
		PositiveTags:   req.PositiveTags,
		WarningTags:    req.WarningTags,
		ShortNote:      req.ShortNote,
		DetailedNote:   req.DetailedNote,
	}
	if req.Rent != nil {
		apartment.Rent = *req.Rent
	}
	if req.Bedrooms != nil {
		apartment.Bedrooms = *req.Bedrooms
	}
	if req.Bathrooms != nil {
		apartment.Bathrooms = *req.Bathrooms
	}
	if req.SquareFeet != nil {
		apartment.SquareFeet = *req.SquareFeet
	}
	if req.Elevator != nil {
		apartment.Elevator = *req.Elevator
	}
	if req.Laundry != nil {
		apartment.Laundry = *req.Laundry
	}
	if req.Doorman != nil {
		apartment.Doorman = *req.Doorman
	}
	if req.LiveInSuper != nil {
		apartment.LiveInSuper = *req.LiveInSuper
	}
	if req.Dishwasher != nil {
		apartment.Dishwasher = *req.Dishwasher
	}
	if req.WorkflowStatus != nil {
		apartment.WorkflowStatus = *req.WorkflowStatus
	}
	applyListingSourceFromURL(&apartment)
	scoring.Apply(&apartment, prefs)
	id, err := s.store.CreateApartment(r.Context(), &apartment)
	if err != nil {
		internalError(w, err)
		return
	}
	apartment.ID = id
	jsonResponse(w, http.StatusCreated, apartment)
}

func (s *Server) handleListApartments(w http.ResponseWriter, r *http.Request) {
	items, err := s.store.ListApartments(r.Context())
	if err != nil {
		internalError(w, err)
		return
	}
	prefs, err := s.store.GetPreferences(r.Context())
	if err != nil {
		internalError(w, err)
		return
	}
	for i := range items {
		scoring.Apply(&items[i], prefs)
	}
	jsonResponse(w, http.StatusOK, items)
}

func (s *Server) handleGetApartment(w http.ResponseWriter, r *http.Request) {
	apartment, err := s.lookupApartment(r.Context(), r.PathValue("id"))
	if err != nil {
		respondLookupError(w, err)
		return
	}
	prefs, err := s.store.GetPreferences(r.Context())
	if err != nil {
		internalError(w, err)
		return
	}
	scoring.Apply(apartment, prefs)
	jsonResponse(w, http.StatusOK, apartment)
}

func (s *Server) handleUpdateApartment(w http.ResponseWriter, r *http.Request) {
	apartment, err := s.lookupApartment(r.Context(), r.PathValue("id"))
	if err != nil {
		respondLookupError(w, err)
		return
	}
	var req models.ApartmentUpdateRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		badRequest(w, err)
		return
	}
	previousAddress := apartment.AddressInput
	applyUpdate(apartment, req)
	if strings.TrimSpace(previousAddress) != strings.TrimSpace(apartment.AddressInput) {
		invalidateAddressDerivedData(apartment)
	}
	applyListingSourceFromURL(apartment)
	prefs, err := s.store.GetPreferences(r.Context())
	if err != nil {
		internalError(w, err)
		return
	}
	scoring.Apply(apartment, prefs)
	if err := s.store.SaveApartment(r.Context(), apartment); err != nil {
		internalError(w, err)
		return
	}
	jsonResponse(w, http.StatusOK, apartment)
}

func (s *Server) handleReviewApartment(w http.ResponseWriter, r *http.Request) {
	apartment, err := s.lookupApartment(r.Context(), r.PathValue("id"))
	if err != nil {
		respondLookupError(w, err)
		return
	}
	var req models.ReviewUpdateRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		badRequest(w, err)
		return
	}
	if err := validateReviewRatings(req); err != nil {
		badRequest(w, err)
		return
	}
	apartment.LayoutSpaceRating = req.LayoutSpaceRating
	apartment.BuildingCommonRating = req.BuildingCommonRating
	apartment.StreetNoiseRating = req.StreetNoiseRating
	apartment.ValueAfterSeeingRating = req.ValueAfterSeeingRating
	apartment.WorkflowStatus = req.WorkflowStatus
	apartment.PositiveTags = req.PositiveTags
	apartment.WarningTags = req.WarningTags
	apartment.ShortNote = req.ShortNote
	apartment.DetailedNote = req.DetailedNote
	now := time.Now().UTC()
	apartment.ReviewedAt = &now
	prefs, err := s.store.GetPreferences(r.Context())
	if err != nil {
		internalError(w, err)
		return
	}
	scoring.Apply(apartment, prefs)
	if err := s.store.SaveApartment(r.Context(), apartment); err != nil {
		internalError(w, err)
		return
	}
	jsonResponse(w, http.StatusOK, apartment)
}

func (s *Server) handleRefreshApartment(w http.ResponseWriter, r *http.Request) {
	apartment, err := s.lookupApartment(r.Context(), r.PathValue("id"))
	if err != nil {
		respondLookupError(w, err)
		return
	}
	var req models.RefreshRequest
	_ = json.NewDecoder(r.Body).Decode(&req)
	updated, err := s.refreshApartment(r.Context(), apartment, req.Domains)
	if err != nil {
		internalError(w, err)
		return
	}
	jsonResponse(w, http.StatusOK, updated)
}

func (s *Server) handleRefreshBatch(w http.ResponseWriter, r *http.Request) {
	var req models.BatchRefreshRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		badRequest(w, err)
		return
	}
	if len(req.ApartmentIDs) == 0 {
		badRequest(w, errors.New("apartmentIds required"))
		return
	}
	// Default empty domains to ALL (matching single-apartment refresh behavior).
	if len(req.Domains) == 0 {
		req.Domains = []models.RefreshDomain{
			models.RefreshVendor,
			models.RefreshGeocode,
			models.RefreshCommute,
			models.RefreshSubway,
			models.RefreshPOI,
		}
	}
	prefs, err := s.store.GetPreferences(r.Context())
	if err != nil {
		internalError(w, err)
		return
	}
	results := make([]models.RefreshResultItem, 0, len(req.ApartmentIDs))
	for _, id := range req.ApartmentIDs {
		apartment, err := s.store.GetApartment(r.Context(), id)
		if err != nil {
			errMsg := "not found"
			if errors.Is(err, data.ErrNotFound) {
				errMsg = "not found"
			}
			results = append(results, models.RefreshResultItem{ID: id, Success: false, Error: errMsg})
			continue
		}
		_, failedDomains := s.clients.Refresh(r.Context(), s.store, apartment, prefs, req.Domains)
		scoring.Apply(apartment, prefs)
		saveErr := s.store.SaveApartment(r.Context(), apartment)
		if saveErr != nil {
			results = append(results, models.RefreshResultItem{ID: id, Success: false, Error: "save failed"})
			continue
		}
		item := models.RefreshResultItem{ID: id, Success: true, Apartment: apartment}
		if len(failedDomains) > 0 {
			item.Error = "partial refresh: " + strings.Join(failedDomains, ", ")
		}
		results = append(results, item)
	}
	sort.Slice(results, func(i, j int) bool { return results[i].ID < results[j].ID })
	jsonResponse(w, http.StatusOK, models.BatchRefreshResponse{Results: results})
}

func (s *Server) refreshApartment(ctx context.Context, apartment *models.Apartment, domains []models.RefreshDomain) (*models.Apartment, error) {
	prefs, err := s.store.GetPreferences(ctx)
	if err != nil {
		return nil, err
	}
	err, _ = s.clients.Refresh(ctx, s.store, apartment, prefs, domains)
	if err != nil {
		// preserve partial refresh behavior
	}
	scoring.Apply(apartment, prefs)
	if err := s.store.SaveApartment(ctx, apartment); err != nil {
		return nil, err
	}
	return apartment, nil
}

func (s *Server) recomputeAll(ctx context.Context, previousPrefs, prefs models.Preferences) error {
	items, err := s.store.ListApartments(ctx)
	if err != nil {
		return err
	}
	for i := range items {
		apartment := items[i]
		invalidateForPreferenceChanges(&apartment, previousPrefs, prefs)
		scoring.Apply(&apartment, prefs)
		if err := s.store.SaveApartment(ctx, &apartment); err != nil {
			return err
		}
	}
	return nil
}

func invalidateAddressDerivedData(apartment *models.Apartment) {
	apartment.AddressNormalized = ""
	apartment.Latitude = 0
	apartment.Longitude = 0
	apartment.GeocodePayloadJSON = ""
	apartment.GeocodedAt = nil
	apartment.CommutePayloadJSON = ""
	apartment.CommuteRefreshedAt = nil
	apartment.RoutePolylineJSON = ""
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

func invalidateForPreferenceChanges(apartment *models.Apartment, previousPrefs, nextPrefs models.Preferences) {
	if previousPrefs.CommuteDestination != nextPrefs.CommuteDestination || previousPrefs.CommuteArriveByHour != nextPrefs.CommuteArriveByHour || previousPrefs.CommuteArriveByMinute != nextPrefs.CommuteArriveByMinute {
		apartment.CommutePayloadJSON = ""
		apartment.CommuteRefreshedAt = nil
		apartment.RoutePolylineJSON = ""
	}
	if previousPrefs.POIRadiusMiles != nextPrefs.POIRadiusMiles {
		// POI display-radius changes mark the prior display context stale without deleting it.
		// The dedicated display payload (POIDisplayPayloadJSON) and its timestamp are preserved so the
		// UI can show cached context with explicit stale labeling until an explicit POI refresh updates
		// the payload for the selected radius. Only the legacy shared POIPayloadJSON field is cleared to
		// avoid accidental reuse during migration.
		apartment.POIPayloadJSON = ""
	}
}

func (s *Server) lookupApartment(ctx context.Context, rawID string) (*models.Apartment, error) {
	id, err := data.ParseID(rawID)
	if err != nil {
		return nil, err
	}
	return s.store.GetApartment(ctx, id)
}

func applyUpdate(apartment *models.Apartment, req models.ApartmentUpdateRequest) {
	if req.AddressInput != nil {
		apartment.AddressInput = *req.AddressInput
	}
	if req.ListingURL != nil {
		apartment.ListingURL = *req.ListingURL
	}
	if req.Rent != nil {
		apartment.Rent = *req.Rent
	}
	if req.Bedrooms != nil {
		apartment.Bedrooms = *req.Bedrooms
	}
	if req.Bathrooms != nil {
		apartment.Bathrooms = *req.Bathrooms
	}
	if req.SquareFeet != nil {
		apartment.SquareFeet = *req.SquareFeet
	}
	if req.Elevator != nil {
		apartment.Elevator = *req.Elevator
	}
	if req.Laundry != nil {
		apartment.Laundry = *req.Laundry
	}
	if req.Doorman != nil {
		apartment.Doorman = *req.Doorman
	}
	if req.LiveInSuper != nil {
		apartment.LiveInSuper = *req.LiveInSuper
	}
	if req.Dishwasher != nil {
		apartment.Dishwasher = *req.Dishwasher
	}
	if req.WorkflowStatus != nil {
		apartment.WorkflowStatus = *req.WorkflowStatus
	}
	if req.PositiveTags != nil {
		apartment.PositiveTags = *req.PositiveTags
	}
	if req.WarningTags != nil {
		apartment.WarningTags = *req.WarningTags
	}
	if req.ShortNote != nil {
		apartment.ShortNote = *req.ShortNote
	}
	if req.DetailedNote != nil {
		apartment.DetailedNote = *req.DetailedNote
	}
	if req.SourceName != nil {
		apartment.SourceName = *req.SourceName
	}
	if req.SourceListingID != nil {
		apartment.SourceListingID = *req.SourceListingID
	}
}

func validateReviewRatings(req models.ReviewUpdateRequest) error {
	if !validRating(req.LayoutSpaceRating) {
		return fmt.Errorf("layoutSpaceRating must be 0 or between 1 and 5")
	}
	if !validRating(req.BuildingCommonRating) {
		return fmt.Errorf("buildingCommonRating must be 0 or between 1 and 5")
	}
	if !validRating(req.StreetNoiseRating) {
		return fmt.Errorf("streetNoiseRating must be 0 or between 1 and 5")
	}
	if !validRating(req.ValueAfterSeeingRating) {
		return fmt.Errorf("valueAfterSeeingRating must be 0 or between 1 and 5")
	}
	return nil
}

func validRating(v int) bool {
	return v == 0 || (v >= 1 && v <= 5)
}

func badRequest(w http.ResponseWriter, err error) {
	jsonError(w, http.StatusBadRequest, err)
}

func internalError(w http.ResponseWriter, err error) {
	jsonError(w, http.StatusInternalServerError, err)
}

func respondLookupError(w http.ResponseWriter, err error) {
	if errors.Is(err, data.ErrNotFound) {
		jsonError(w, http.StatusNotFound, err)
		return
	}
	jsonError(w, http.StatusBadRequest, err)
}

func jsonError(w http.ResponseWriter, status int, err error) {
	jsonResponse(w, status, map[string]string{"error": err.Error()})
}

func jsonResponse(w http.ResponseWriter, status int, value any) {
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(status)
	_ = json.NewEncoder(w).Encode(models.APIResponse[any]{Data: value})
}
