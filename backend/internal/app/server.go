package app

import (
	"context"
	"crypto/rand"
	"encoding/hex"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"net/http"
	"os"
	"sort"
	"strconv"
	"strings"
	"sync"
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
	srv := &Server{
		config: cfg,
		store:  store,
		clients: integrations.NewClientsWithVendorPolicy(
			cfg.GoogleMapsAPIKey,
			cfg.OpenRouteServiceKey,
			cfg.RentCastAPIKey,
			cfg.RentCastEnrichmentEnabled,
		),
	}

	if err := store.ResetStalePending(context.Background()); err != nil {
		return nil, err
	}

	mux := http.NewServeMux()
	mux.HandleFunc("GET /api/apartments", srv.handleListApartments)
	mux.HandleFunc("GET /api/map-data", srv.handleGetMapData)
	mux.HandleFunc("POST /api/apartments", srv.handleCreateApartment)
	mux.HandleFunc("POST /api/apartments/refresh", srv.handleRefreshBatch)
	mux.HandleFunc("GET /api/apartments/{id}", srv.handleGetApartment)
	mux.HandleFunc("PATCH /api/apartments/{id}", srv.handleUpdateApartment)
	mux.HandleFunc("POST /api/apartments/{id}/refresh", srv.handleRefreshApartment)
	mux.HandleFunc("GET /api/apartments/{id}/status", srv.handleApartmentStatus)
	mux.HandleFunc("PATCH /api/apartments/{id}/review", srv.handleReviewApartment)
	mux.HandleFunc("GET /api/scoring", srv.handleGetScoring)
	mux.HandleFunc("PUT /api/scoring", srv.handlePutScoring)
	mux.HandleFunc("POST /api/telemetry", srv.handleTelemetry)
	mux.HandleFunc("GET /metrics", srv.handleMetrics)
	mux.HandleFunc("GET /api/healthz", func(w http.ResponseWriter, _ *http.Request) {
		jsonResponse(w, http.StatusOK, map[string]string{"status": "ok"})
	})
	handler := srv.withLogging(srv.withCORS(mux))
	srv.http = &http.Server{Addr: cfg.Address, Handler: handler, ReadHeaderTimeout: 10 * time.Second}
	return srv.http, nil
}

func (s *Server) withLogging(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		start := time.Now()
		requestID := strings.TrimSpace(r.Header.Get("X-Request-Id"))
		if requestID == "" {
			requestID = generateRequestID()
		}
		r = r.WithContext(context.WithValue(r.Context(), requestIDContextKey, requestID))
		w.Header().Set("X-Request-Id", requestID)
		recorder := &statusRecorder{ResponseWriter: w, status: http.StatusOK}
		next.ServeHTTP(recorder, r)
		duration := time.Since(start)
		route := requestRoute(r)
		statusClass := statusClass(recorder.status)
		observeHTTP(route, r.Method, statusClass, duration)
		writeJSONLog(logEvent{
			Level:      "info",
			Component:  "http",
			Operation:  "request",
			RequestID:  requestID,
			Method:     r.Method,
			Route:      route,
			Status:     recorder.status,
			DurationMS: duration.Milliseconds(),
		})
	})
}

func (s *Server) withCORS(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Access-Control-Allow-Origin", s.config.FrontendOrigin)
		w.Header().Set("Access-Control-Allow-Headers", "Content-Type, X-Request-Id")
		w.Header().Set("Access-Control-Allow-Methods", "GET,POST,PATCH,PUT,OPTIONS")
		w.Header().Set("Access-Control-Expose-Headers", "X-Request-Id, X-Vendor-Enrichment-Enabled")
		w.Header().Set(
			"X-Vendor-Enrichment-Enabled",
			strconv.FormatBool(s.config.RentCastEnrichmentEnabled),
		)
		if r.Method == http.MethodOptions {
			w.WriteHeader(http.StatusNoContent)
			return
		}
		next.ServeHTTP(w, r)
	})
}

func (s *Server) handleGetScoring(w http.ResponseWriter, r *http.Request) {
	prefs, err := s.store.GetScoring(r.Context())
	if err != nil {
		internalError(w, err)
		return
	}
	jsonResponse(w, http.StatusOK, prefs)
}

func (s *Server) handlePutScoring(w http.ResponseWriter, r *http.Request) {
	previousPrefs, err := s.store.GetScoring(r.Context())
	if err != nil {
		internalError(w, err)
		return
	}
	prefs := models.DefaultScoring()
	if err := json.NewDecoder(r.Body).Decode(&prefs); err != nil {
		badRequest(w, err)
		return
	}
	if err := s.store.SaveScoring(r.Context(), prefs); err != nil {
		internalError(w, err)
		return
	}
	if err := s.recomputeAll(r.Context(), previousPrefs, prefs); err != nil {
		internalError(w, err)
		return
	}
	jsonResponse(w, http.StatusOK, prefs)
}

func (s *Server) handleTelemetry(w http.ResponseWriter, r *http.Request) {
	var req frontendTelemetryRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		badRequest(w, err)
		return
	}
	if err := validateTelemetryRequest(req); err != nil {
		badRequest(w, err)
		return
	}
	requestID := strings.TrimSpace(req.RequestID)
	if requestID == "" {
		requestID = strings.TrimSpace(r.Header.Get("X-Request-Id"))
	}
	observeFrontendTelemetry(req.FlowName, req.Outcome)
	writeJSONLog(logEvent{
		Level:      "info",
		Component:  "telemetry",
		Operation:  "ingest",
		RequestID:  requestID,
		EventName:  req.EventName,
		FlowName:   req.FlowName,
		Outcome:    req.Outcome,
		Summary:    firstNonEmpty(strings.TrimSpace(req.Summary), strings.TrimSpace(req.Context)),
		Context:    strings.TrimSpace(req.Context),
		DurationMS: 0,
	})
	w.WriteHeader(http.StatusNoContent)
}

func (s *Server) handleMetrics(w http.ResponseWriter, _ *http.Request) {
	w.Header().Set("Content-Type", "text/plain; version=0.0.4; charset=utf-8")
	_, _ = io.WriteString(w, renderMetrics(
		httpMetricsText(),
		frontendTelemetryMetricsText(),
		data.MetricsText(),
		integrations.MetricsText(),
	))
}

func (s *Server) handleGetMapData(w http.ResponseWriter, r *http.Request) {
	mapData, err := s.store.GetMapData(r.Context())
	if err != nil {
		internalError(w, err)
		return
	}
	jsonResponse(w, http.StatusOK, mapData)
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
	prefs, err := s.store.GetScoring(r.Context())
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
	apartment.RefreshStatus = models.RefreshPending

	jsonResponse(w, http.StatusCreated, apartment)

	// Auto-refresh geo data in background — non-blocking so create never times out
	s.refreshInBackground(id, []models.RefreshDomain{
		models.RefreshGeocode,
		models.RefreshCommute,
		models.RefreshSubway,
		models.RefreshPOI,
	})
}

func (s *Server) handleListApartments(w http.ResponseWriter, r *http.Request) {
	items, err := s.store.ListApartments(r.Context())
	if err != nil {
		internalError(w, err)
		return
	}
	prefs, err := s.store.GetScoring(r.Context())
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
	prefs, err := s.store.GetScoring(r.Context())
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
	addressChanged := strings.TrimSpace(previousAddress) != strings.TrimSpace(apartment.AddressInput)
	if addressChanged {
		invalidateAddressDerivedData(apartment)
		apartment.RefreshStatus = models.RefreshPending
	}
	applyListingSourceFromURL(apartment)
	prefs, err := s.store.GetScoring(r.Context())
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

	if addressChanged {
		s.refreshInBackground(apartment.ID, []models.RefreshDomain{
			models.RefreshGeocode,
			models.RefreshCommute,
			models.RefreshSubway,
			models.RefreshPOI,
		})
	}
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
	prefs, err := s.store.GetScoring(r.Context())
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

func (s *Server) refreshInBackground(apartmentID int64, domains []models.RefreshDomain) {
	writeJSONLog(logEvent{
		Level:     "info",
		Component: "refresh",
		Operation: "goroutine_start",
		Error:     fmt.Sprintf("apartment %d", apartmentID),
	})

	go func() {
		ctx, cancel := context.WithTimeout(context.Background(), 90*time.Second)
		defer cancel()

		defer func() {
			if rec := recover(); rec != nil {
				writeJSONLog(logEvent{
					Level:     "error",
					Component: "refresh",
					Operation: "goroutine_panic",
					Error:     fmt.Sprintf("apartment %d panic: %v", apartmentID, rec),
				})
				if err := s.store.SetRefreshStatus(context.Background(), apartmentID, models.RefreshFailed); err != nil {
					writeJSONLog(logEvent{
						Level:     "error",
						Component: "refresh",
						Operation: "goroutine_set_status_failed",
						Error:     fmt.Sprintf("apartment %d: %v", apartmentID, err),
					})
				}
			}
		}()

		apartment, lookupErr := s.store.GetApartment(ctx, apartmentID)
		if lookupErr != nil {
			writeJSONLog(logEvent{
				Level:     "error",
				Component: "refresh",
				Operation: "goroutine_lookup_failed",
				Error:     fmt.Sprintf("apartment %d: %v", apartmentID, lookupErr),
			})
			s.setRefreshFailed(apartmentID)
			return
		}

		prefs, prefsErr := s.store.GetScoring(ctx)
		if prefsErr != nil {
			writeJSONLog(logEvent{
				Level:     "error",
				Component: "refresh",
				Operation: "goroutine_scoring_failed",
				Error:     fmt.Sprintf("apartment %d: %v", apartmentID, prefsErr),
			})
			s.setRefreshFailed(apartmentID)
			return
		}

		_, failedDomains := s.clients.Refresh(ctx, s.store, apartment, prefs, domains)
		scoring.Apply(apartment, prefs)

		if saveErr := s.store.SaveApartment(ctx, apartment); saveErr != nil {
			writeJSONLog(logEvent{
				Level:     "error",
				Component: "refresh",
				Operation: "goroutine_save_failed",
				Error:     fmt.Sprintf("apartment %d: %v", apartmentID, saveErr),
			})
			s.setRefreshFailed(apartmentID)
			return
		}

		if len(domains) > 0 && len(failedDomains) == len(domains) {
			s.setRefreshFailed(apartmentID)
			writeJSONLog(logEvent{
				Level:     "warn",
				Component: "refresh",
				Operation: "goroutine_all_failed",
				Error:     fmt.Sprintf("apartment %d: all domains failed", apartmentID),
			})
		} else {
			if err := s.store.SetRefreshStatus(context.Background(), apartmentID, models.RefreshCompleted); err != nil {
				writeJSONLog(logEvent{
					Level:     "error",
					Component: "refresh",
					Operation: "goroutine_set_status_failed",
					Error:     fmt.Sprintf("apartment %d: %v", apartmentID, err),
				})
				return
			}
			writeJSONLog(logEvent{
				Level:     "info",
				Component: "refresh",
				Operation: "goroutine_complete",
				Error:     fmt.Sprintf("apartment %d refreshed", apartmentID),
			})
		}
	}()
}

func (s *Server) setRefreshFailed(apartmentID int64) {
	if err := s.store.SetRefreshStatus(context.Background(), apartmentID, models.RefreshFailed); err != nil {
		writeJSONLog(logEvent{
			Level:     "error",
			Component: "refresh",
			Operation: "goroutine_set_status_failed",
			Error:     fmt.Sprintf("apartment %d: %v", apartmentID, err),
		})
	}
}

func (s *Server) handleRefreshApartment(w http.ResponseWriter, r *http.Request) {
	apartment, err := s.lookupApartment(r.Context(), r.PathValue("id"))
	if err != nil {
		respondLookupError(w, err)
		return
	}
	var req models.RefreshRequest
	_ = json.NewDecoder(r.Body).Decode(&req)

	if !req.Force && apartment.RefreshStatus == models.RefreshPending {
		jsonResponse(w, http.StatusConflict, map[string]bool{"accepted": false, "conflict": true})
		return
	}

	if apartment.RefreshStatus != models.RefreshPending {
		if err := s.store.SetRefreshStatus(r.Context(), apartment.ID, models.RefreshPending); err != nil {
			internalError(w, err)
			return
		}
	}

	jsonResponse(w, http.StatusAccepted, map[string]bool{"accepted": true})
	s.refreshInBackground(apartment.ID, req.Domains)
}

func (s *Server) handleApartmentStatus(w http.ResponseWriter, r *http.Request) {
	id, err := data.ParseID(r.PathValue("id"))
	if err != nil {
		jsonError(w, http.StatusBadRequest, err)
		return
	}
	apartment, err := s.store.GetApartment(r.Context(), id)
	if err != nil {
		respondLookupError(w, err)
		return
	}
	jsonResponse(w, http.StatusOK, map[string]any{
		"id":             apartment.ID,
		"refresh_status": apartment.RefreshStatus,
	})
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
	if len(req.Domains) == 0 {
		req.Domains = []models.RefreshDomain{
			models.RefreshGeocode,
			models.RefreshCommute,
			models.RefreshSubway,
			models.RefreshPOI,
		}
	}

	// Set all to pending
	for _, id := range req.ApartmentIDs {
		if err := s.store.SetRefreshStatus(r.Context(), id, models.RefreshPending); err != nil {
			writeJSONLog(logEvent{
				Level:     "error",
				Component: "refresh",
				Operation: "batch_set_pending_failed",
				Error:     fmt.Sprintf("apartment %d: %v", id, err),
			})
		}
	}

	jsonResponse(w, http.StatusAccepted, map[string]bool{"accepted": true})

	// Spawn N goroutines, one per apartment
	for _, id := range req.ApartmentIDs {
		s.refreshInBackground(id, req.Domains)
	}
}

func (s *Server) refreshApartment(ctx context.Context, apartment *models.Apartment, domains []models.RefreshDomain) (*models.Apartment, error) {
	prefs, err := s.store.GetScoring(ctx)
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

func (s *Server) recomputeAll(ctx context.Context, previousPrefs, prefs models.Scoring) error {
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
	apartment.VendorPayloadJSON = ""
	apartment.VendorSuggestion = nil
	apartment.VendorRefreshedAt = nil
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

func invalidateForPreferenceChanges(apartment *models.Apartment, previousPrefs, nextPrefs models.Scoring) {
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

func (s *Server) Handler() http.Handler {
	mux := http.NewServeMux()
	mux.HandleFunc("GET /api/apartments", s.handleListApartments)
	mux.HandleFunc("GET /api/map-data", s.handleGetMapData)
	mux.HandleFunc("POST /api/apartments", s.handleCreateApartment)
	mux.HandleFunc("POST /api/apartments/refresh", s.handleRefreshBatch)
	mux.HandleFunc("GET /api/apartments/{id}", s.handleGetApartment)
	mux.HandleFunc("PATCH /api/apartments/{id}", s.handleUpdateApartment)
	mux.HandleFunc("POST /api/apartments/{id}/refresh", s.handleRefreshApartment)
	mux.HandleFunc("GET /api/apartments/{id}/status", s.handleApartmentStatus)
	mux.HandleFunc("PATCH /api/apartments/{id}/review", s.handleReviewApartment)
	mux.HandleFunc("GET /api/scoring", s.handleGetScoring)
	mux.HandleFunc("PUT /api/scoring", s.handlePutScoring)
	mux.HandleFunc("POST /api/telemetry", s.handleTelemetry)
	mux.HandleFunc("GET /metrics", s.handleMetrics)
	mux.HandleFunc("GET /api/healthz", func(w http.ResponseWriter, _ *http.Request) {
		jsonResponse(w, http.StatusOK, map[string]string{"status": "ok"})
	})
	return s.withLogging(s.withCORS(mux))
}

type statusRecorder struct {
	http.ResponseWriter
	status int
}

func (r *statusRecorder) WriteHeader(status int) {
	r.status = status
	r.ResponseWriter.WriteHeader(status)
}

type logEvent struct {
	Level      string `json:"level"`
	Component  string `json:"component"`
	Operation  string `json:"operation"`
	RequestID  string `json:"request_id,omitempty"`
	Method     string `json:"method,omitempty"`
	Route      string `json:"route,omitempty"`
	Status     int    `json:"status,omitempty"`
	DurationMS int64  `json:"duration_ms,omitempty"`
	Error      string `json:"error,omitempty"`
	EventName  string `json:"event_name,omitempty"`
	FlowName   string `json:"flow_name,omitempty"`
	Outcome    string `json:"outcome,omitempty"`
	Summary    string `json:"summary,omitempty"`
	Context    string `json:"context,omitempty"`
}

type frontendTelemetryRequest struct {
	EventName string `json:"event_name"`
	FlowName  string `json:"flow_name"`
	RequestID string `json:"request_id"`
	Outcome   string `json:"outcome"`
	Context   string `json:"context"`
	Summary   string `json:"summary"`
}

var requestIDContextKey = "nycmetrostay.request_id"

func validateTelemetryRequest(req frontendTelemetryRequest) error {
	if strings.TrimSpace(req.EventName) == "" {
		return errors.New("event_name is required")
	}
	if strings.TrimSpace(req.FlowName) == "" {
		return errors.New("flow_name is required")
	}
	if !isAllowedTelemetryOutcome(req.Outcome) {
		return fmt.Errorf("outcome must be success, fallback, failure, or dropped")
	}
	if strings.TrimSpace(req.Context) == "" && strings.TrimSpace(req.Summary) == "" {
		return errors.New("context or summary is required")
	}
	if !isAllowedTelemetryFlow(req.FlowName) {
		return fmt.Errorf("unsupported flow_name %q", req.FlowName)
	}
	return nil
}

func isAllowedTelemetryOutcome(value string) bool {
	switch strings.TrimSpace(value) {
	case "success", "fallback", "failure", "dropped":
		return true
	default:
		return false
	}
}

func isAllowedTelemetryFlow(value string) bool {
	switch strings.TrimSpace(value) {
	case "apartment_load", "apartment_save", "refresh", "scoring_save", "map_refresh", "runtime_error", "fallback_cache", "fallback_demo", "workspace_interaction", "external_handoff":
		return true
	default:
		return false
	}
}

func requestRoute(r *http.Request) string {
	if pattern := strings.TrimSpace(r.Pattern); pattern != "" {
		return pattern
	}
	if r.Method == http.MethodOptions {
		return "preflight"
	}
	switch r.URL.Path {
	case "/metrics", "/api/telemetry", "/api/healthz":
		return r.URL.Path
	default:
		return "unmatched"
	}
}

func statusClass(status int) string {
	switch {
	case status >= 500:
		return "5xx"
	case status >= 400:
		return "4xx"
	case status >= 300:
		return "3xx"
	default:
		return "2xx"
	}
}

func generateRequestID() string {
	var raw [16]byte
	if _, err := rand.Read(raw[:]); err != nil {
		now := time.Now().UTC().UnixNano()
		return fmt.Sprintf("%x", now)
	}
	return hex.EncodeToString(raw[:])
}

func firstNonEmpty(values ...string) string {
	for _, value := range values {
		if trimmed := strings.TrimSpace(value); trimmed != "" {
			return trimmed
		}
	}
	return ""
}

func writeJSONLog(entry logEvent) {
	encoded, err := json.Marshal(entry)
	if err != nil {
		return
	}
	_, _ = os.Stdout.Write(append(encoded, '\n'))
}

type metricRegistry struct {
	mu           sync.Mutex
	counts       map[string]int64
	durationCnts map[string]int64
	durationSums map[string]float64
}

func newMetricRegistry() *metricRegistry {
	return &metricRegistry{
		counts:       map[string]int64{},
		durationCnts: map[string]int64{},
		durationSums: map[string]float64{},
	}
}

func (r *metricRegistry) observeCounter(name string, labels map[string]string) {
	r.mu.Lock()
	defer r.mu.Unlock()
	r.counts[metricKey(name, labels)]++
}

func (r *metricRegistry) observeDuration(name string, labels map[string]string, duration time.Duration) {
	r.mu.Lock()
	defer r.mu.Unlock()
	key := metricKey(name, labels)
	r.durationCnts[key]++
	r.durationSums[key] += duration.Seconds()
}

func (r *metricRegistry) render(baseName string, help string) string {
	r.mu.Lock()
	defer r.mu.Unlock()
	var keys []string
	for key := range r.counts {
		if strings.HasPrefix(key, baseName+"|") {
			keys = append(keys, key)
		}
	}
	sort.Strings(keys)
	var b strings.Builder
	fmt.Fprintf(&b, "# HELP %s %s\n", baseName, help)
	fmt.Fprintf(&b, "# TYPE %s counter\n", baseName)
	for _, key := range keys {
		labels := strings.TrimPrefix(key, baseName+"|")
		fmt.Fprintf(&b, "%s{%s} %d\n", baseName, labels, r.counts[key])
	}
	return b.String()
}

func (r *metricRegistry) renderDuration(baseName string, help string) string {
	r.mu.Lock()
	defer r.mu.Unlock()
	var keys []string
	for key := range r.durationCnts {
		if strings.HasPrefix(key, baseName+"|") {
			keys = append(keys, key)
		}
	}
	sort.Strings(keys)
	var b strings.Builder
	fmt.Fprintf(&b, "# HELP %s %s\n", baseName, help)
	fmt.Fprintf(&b, "# TYPE %s summary\n", baseName)
	for _, key := range keys {
		labels := strings.TrimPrefix(key, baseName+"|")
		fmt.Fprintf(&b, "%s_count{%s} %d\n", baseName, labels, r.durationCnts[key])
		fmt.Fprintf(&b, "%s_sum{%s} %.6f\n", baseName, labels, r.durationSums[key])
	}
	return b.String()
}

func metricKey(name string, labels map[string]string) string {
	if len(labels) == 0 {
		return name + "|"
	}
	keys := make([]string, 0, len(labels))
	for key := range labels {
		keys = append(keys, key)
	}
	sort.Strings(keys)
	parts := make([]string, 0, len(keys))
	for _, key := range keys {
		parts = append(parts, fmt.Sprintf("%s=%q", key, labels[key]))
	}
	return name + "|" + strings.Join(parts, ",")
}

var appMetrics = newMetricRegistry()

func observeHTTP(route, method, status string, duration time.Duration) {
	labels := map[string]string{"method": method, "route": route, "status": status}
	appMetrics.observeCounter("nycmetrostay_http_requests_total", labels)
	appMetrics.observeDuration("nycmetrostay_http_request_duration_seconds", labels, duration)
}

func observeFrontendTelemetry(flow, outcome string) {
	labels := map[string]string{"flow": flow, "outcome": outcome}
	appMetrics.observeCounter("nycmetrostay_frontend_telemetry_total", labels)
}

func httpMetricsText() string {
	return appMetrics.render("nycmetrostay_http_requests_total", "HTTP request counts by method, route, and status class") +
		appMetrics.renderDuration("nycmetrostay_http_request_duration_seconds", "HTTP request latency in seconds")
}

func frontendTelemetryMetricsText() string {
	return appMetrics.render("nycmetrostay_frontend_telemetry_total", "Frontend telemetry events by flow and outcome")
}

func renderMetrics(chunks ...string) string {
	var b strings.Builder
	for _, chunk := range chunks {
		if strings.TrimSpace(chunk) == "" {
			continue
		}
		b.WriteString(chunk)
		if !strings.HasSuffix(chunk, "\n") {
			b.WriteString("\n")
		}
	}
	return b.String()
}
