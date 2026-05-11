package data

import (
	"context"
	"database/sql"
	"encoding/json"
	"errors"
	"fmt"
	"math"
	"os"
	"path/filepath"
	"sort"
	"strings"
	"sync"
	"time"

	_ "modernc.org/sqlite"

	"nycmetrostay/backend/internal/models"
)

type Store struct {
	db *sql.DB
}

type dbMetricRegistry struct {
	mu           sync.Mutex
	counts       map[string]int64
	durationCnts map[string]int64
	durationSums map[string]float64
}

func newDBMetricRegistry() *dbMetricRegistry {
	return &dbMetricRegistry{
		counts:       map[string]int64{},
		durationCnts: map[string]int64{},
		durationSums: map[string]float64{},
	}
}

var dbMetrics = newDBMetricRegistry()

const requestIDContextKey = "nycmetrostay.request_id"

type dbLogEvent struct {
	Level      string `json:"level"`
	Component  string `json:"component"`
	Operation  string `json:"operation"`
	RequestID  string `json:"request_id,omitempty"`
	DurationMS int64  `json:"duration_ms,omitempty"`
	Error      string `json:"error,omitempty"`
}

func Open(path string) (*Store, error) {
	start := time.Now()
	var err error
	defer func() {
		observeDB(context.Background(), "open", start, err)
	}()
	if mkErr := os.MkdirAll(filepath.Dir(path), 0o755); mkErr != nil {
		err = mkErr
		return nil, err
	}
	db, openErr := sql.Open("sqlite", path)
	err = openErr
	if err != nil {
		return nil, err
	}
	db.SetMaxOpenConns(1)
	_, err = db.Exec(`PRAGMA journal_mode=WAL; PRAGMA busy_timeout=5000; PRAGMA foreign_keys=ON;`)
	if err != nil {
		return nil, err
	}
	store := &Store{db: db}
	if err = store.migrate(context.Background()); err != nil {
		return nil, err
	}
	if err = store.ensureScoring(context.Background()); err != nil {
		return nil, err
	}
	return store, nil
}

func (s *Store) Close() error { return s.db.Close() }

func (s *Store) migrate(ctx context.Context) error {
	start := time.Now()
	var err error
	defer func() {
		observeDB(ctx, "migrate", start, err)
	}()
	stmts := []string{
		`create table if not exists apartments (
			id integer primary key autoincrement,
			address_input text not null,
			address_normalized text not null default '',
			listing_url text not null default '',
			source_name text not null default '',
			source_listing_id text not null default '',
			rent real not null default 0,
			bedrooms real not null default 0,
			bathrooms real not null default 0,
			square_feet real not null default 0,
			elevator text not null default 'unknown',
			laundry text not null default 'unknown',
			doorman text not null default 'unknown',
			live_in_super text not null default 'unknown',
			dishwasher text not null default 'unknown',
			latitude real not null default 0,
			longitude real not null default 0,
			vendor_payload_json text not null default '',
			geocode_payload_json text not null default '',
			commute_payload_json text not null default '',
			subway_payload_json text not null default '',
			poi_payload_json text not null default '',
			route_polyline text,
			workflow_status text not null default 'new',
			positive_tags_json text not null default '[]',
			warning_tags_json text not null default '[]',
			short_note text not null default '',
			detailed_note text not null default '',
			layout_space_rating integer not null default 0,
			building_common_rating integer not null default 0,
			street_noise_rating integer not null default 0,
			value_after_seeing_rating integer not null default 0,
			must_have_state text not null default 'unresolved',
			confidence text not null default 'low',
			search_fit_score integer not null default 0,
			location_fit integer not null default 0,
			apartment_spec_fit integer not null default 0,
			review_adjustment integer not null default 0,
			final_decision_score integer not null default 0,
			vendor_refreshed_at text,
			geocoded_at text,
			commute_refreshed_at text,
			subway_refreshed_at text,
			poi_refreshed_at text,
			reviewed_at text,
			refresh_status text not null default 'idle'
		);`,
		`create table if not exists scoring (
			id integer primary key check (id = 1),
			budget_min real not null,
			budget_max real not null,
			square_feet_min real not null,
			square_feet_ideal real not null,
			bedrooms_min integer not null,
			bedrooms_max integer not null,
			bathrooms_min real not null,
			bathrooms_max real not null,
			elevator_importance text not null,
			laundry_importance text not null,
			laundry_in_unit_preferred integer not null,
			doorman_importance text not null,
			live_in_super_importance text not null,
			dishwasher_importance text not null,
			poi_radius_miles real not null,
			commute_destination text not null,
			commute_arrive_by_hour integer not null,
			commute_arrive_by_minute integer not null
		);`,
		`create table if not exists poi_points (
			id integer primary key autoincrement,
			apartment_id integer not null,
			name text not null default '',
			type text not null default '',
			latitude real not null default 0,
			longitude real not null default 0,
			distance_m real not null default 0,
			osm_id integer not null default 0,
			google_place_id text not null default ''
		);`,
		`create index if not exists idx_poi_points_apartment_id on poi_points(apartment_id)`,
	}
	for _, stmt := range stmts {
		if _, execErr := s.db.ExecContext(ctx, stmt); execErr != nil {
			err = execErr
			return err
		}
	}
	for _, stmt := range []string{
		`alter table apartments add column subway_scoring_payload_json text not null default ''`,
		`alter table apartments add column poi_scoring_payload_json text not null default ''`,
		`alter table apartments add column poi_display_payload_json text not null default ''`,
		`alter table apartments add column route_polyline text`,
		`alter table apartments add column poi_scoring_refreshed_at text`,
		`alter table apartments add column poi_display_refreshed_at text`,
		`alter table apartments add column google_place_id text not null default ''`,
	} {
		if execErr := s.execIfMissingColumn(ctx, "apartments", stmt); execErr != nil {
			err = execErr
			return err
		}
	}
	for _, stmt := range []string{
		`alter table poi_points add column google_place_id text not null default ''`,
	} {
		if execErr := s.execIfMissingColumn(ctx, "poi_points", stmt); execErr != nil {
			err = execErr
			return err
		}
	}
	// Add refresh_status column (async refresh polling)
	if execErr := s.execIfMissingColumn(ctx, "apartments", `alter table apartments add column refresh_status text not null default 'idle'`); execErr != nil {
		err = execErr
		return err
	}
	// SQLite DEFAULT only applies to new rows; existing rows get NULL
	_, err = s.db.ExecContext(ctx, `update apartments set refresh_status = 'idle' where refresh_status is null`)
	return err
}

func (s *Store) execIfMissingColumn(ctx context.Context, tableName, stmt string) error {
	column := strings.Fields(stmt)
	if len(column) < 6 {
		return fmt.Errorf("unable to parse migration statement: %s", stmt)
	}
	columnName := column[5]
	rows, err := s.db.QueryContext(ctx, `pragma table_info(`+tableName+`)`)
	if err != nil {
		return err
	}
	defer rows.Close()
	for rows.Next() {
		var cid int
		var name string
		var typ string
		var notnull int
		var dflt sql.NullString
		var pk int
		if err := rows.Scan(&cid, &name, &typ, &notnull, &dflt, &pk); err != nil {
			return err
		}
		if name == columnName {
			return nil
		}
	}
	_, err = s.db.ExecContext(ctx, stmt)
	return err
}

func (s *Store) ensureScoring(ctx context.Context) error {
	start := time.Now()
	var err error
	defer func() {
		observeDB(ctx, "ensure_scoring", start, err)
	}()
	var count int
	if err = s.db.QueryRowContext(ctx, `select count(*) from scoring where id = 1`).Scan(&count); err != nil {
		return err
	}
	if count > 0 {
		return nil
	}
	prefs := models.DefaultScoring()
	return s.SaveScoring(ctx, prefs)
}

func (s *Store) SaveScoring(ctx context.Context, prefs models.Scoring) error {
	start := time.Now()
	var err error
	defer func() {
		observeDB(ctx, "save_scoring", start, err)
	}()
	_, err = s.db.ExecContext(ctx, `insert into scoring (
		id, budget_min, budget_max, square_feet_min, square_feet_ideal, bedrooms_min, bedrooms_max, bathrooms_min, bathrooms_max,
		elevator_importance, laundry_importance, laundry_in_unit_preferred, doorman_importance, live_in_super_importance, dishwasher_importance,
		poi_radius_miles, commute_destination, commute_arrive_by_hour, commute_arrive_by_minute
	) values (1,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)
		on conflict(id) do update set
		budget_min=excluded.budget_min,
		budget_max=excluded.budget_max,
		square_feet_min=excluded.square_feet_min,
		square_feet_ideal=excluded.square_feet_ideal,
		bedrooms_min=excluded.bedrooms_min,
		bedrooms_max=excluded.bedrooms_max,
		bathrooms_min=excluded.bathrooms_min,
		bathrooms_max=excluded.bathrooms_max,
		elevator_importance=excluded.elevator_importance,
		laundry_importance=excluded.laundry_importance,
		laundry_in_unit_preferred=excluded.laundry_in_unit_preferred,
		doorman_importance=excluded.doorman_importance,
		live_in_super_importance=excluded.live_in_super_importance,
		dishwasher_importance=excluded.dishwasher_importance,
		poi_radius_miles=excluded.poi_radius_miles,
		commute_destination=excluded.commute_destination,
		commute_arrive_by_hour=excluded.commute_arrive_by_hour,
		commute_arrive_by_minute=excluded.commute_arrive_by_minute`,
		prefs.BudgetMin, prefs.BudgetMax, prefs.SquareFeetMin, prefs.SquareFeetIdeal, prefs.BedroomsMin, prefs.BedroomsMax,
		prefs.BathroomsMin, prefs.BathroomsMax, prefs.ElevatorImportance, prefs.LaundryImportance, boolToInt(prefs.LaundryInUnitPreferred),
		prefs.DoormanImportance, prefs.LiveInSuperImportance, prefs.DishwasherImportance, prefs.POIRadiusMiles, prefs.CommuteDestination,
		prefs.CommuteArriveByHour, prefs.CommuteArriveByMinute)
	return err
}

func (s *Store) GetScoring(ctx context.Context) (models.Scoring, error) {
	start := time.Now()
	var err error
	defer func() {
		observeDB(ctx, "get_scoring", start, err)
	}()
	row := s.db.QueryRowContext(ctx, `select budget_min, budget_max, square_feet_min, square_feet_ideal, bedrooms_min, bedrooms_max, bathrooms_min, bathrooms_max,
		elevator_importance, laundry_importance, laundry_in_unit_preferred, doorman_importance, live_in_super_importance, dishwasher_importance,
		poi_radius_miles, commute_destination, commute_arrive_by_hour, commute_arrive_by_minute from scoring where id = 1`)
	prefs := models.Scoring{}
	var laundryPref int
	err = row.Scan(&prefs.BudgetMin, &prefs.BudgetMax, &prefs.SquareFeetMin, &prefs.SquareFeetIdeal, &prefs.BedroomsMin, &prefs.BedroomsMax,
		&prefs.BathroomsMin, &prefs.BathroomsMax, &prefs.ElevatorImportance, &prefs.LaundryImportance, &laundryPref,
		&prefs.DoormanImportance, &prefs.LiveInSuperImportance, &prefs.DishwasherImportance, &prefs.POIRadiusMiles,
		&prefs.CommuteDestination, &prefs.CommuteArriveByHour, &prefs.CommuteArriveByMinute)
	prefs.LaundryInUnitPreferred = laundryPref == 1
	return prefs, err
}

func (s *Store) CreateApartment(ctx context.Context, apartment *models.Apartment) (int64, error) {
	start := time.Now()
	var err error
	defer func() {
		observeDB(ctx, "create_apartment", start, err)
	}()
	if apartment.WorkflowStatus == "" {
		apartment.WorkflowStatus = models.WorkflowNew
	}
	if apartment.Elevator == "" {
		apartment.Elevator = models.FeatureUnknown
	}
	if apartment.Laundry == "" {
		apartment.Laundry = models.LaundryUnknown
	}
	if apartment.Doorman == "" {
		apartment.Doorman = models.FeatureUnknown
	}
	if apartment.LiveInSuper == "" {
		apartment.LiveInSuper = models.FeatureUnknown
	}
	if apartment.Dishwasher == "" {
		apartment.Dishwasher = models.FeatureUnknown
	}
	positive, _ := json.Marshal(apartment.PositiveTags)
	warnings, _ := json.Marshal(apartment.WarningTags)
	var res sql.Result
	res, err = s.db.ExecContext(ctx, `insert into apartments (
		address_input, address_normalized, listing_url, source_name, source_listing_id, rent, bedrooms, bathrooms, square_feet,
		elevator, laundry, doorman, live_in_super, dishwasher, latitude, longitude,
		google_place_id, vendor_payload_json, geocode_payload_json, commute_payload_json, subway_payload_json, poi_payload_json, subway_scoring_payload_json, poi_scoring_payload_json, poi_display_payload_json,
		route_polyline,
		workflow_status, positive_tags_json, warning_tags_json, short_note, detailed_note,
		layout_space_rating, building_common_rating, street_noise_rating, value_after_seeing_rating,
		must_have_state, confidence, search_fit_score, location_fit, apartment_spec_fit, review_adjustment, final_decision_score,
		vendor_refreshed_at, geocoded_at, commute_refreshed_at, subway_refreshed_at, poi_scoring_refreshed_at, poi_display_refreshed_at, poi_refreshed_at, reviewed_at, refresh_status
	) values (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
		apartment.AddressInput, apartment.AddressNormalized, apartment.ListingURL, apartment.SourceName, apartment.SourceListingID,
		apartment.Rent, apartment.Bedrooms, apartment.Bathrooms, apartment.SquareFeet,
		apartment.Elevator, apartment.Laundry, apartment.Doorman, apartment.LiveInSuper, apartment.Dishwasher,
		apartment.Latitude, apartment.Longitude,
		apartment.GooglePlaceID, apartment.VendorPayloadJSON, "", apartment.CommutePayloadJSON, apartment.SubwayPayloadJSON, apartment.POIPayloadJSON, apartment.SubwayScoringPayloadJSON, apartment.POIScoringPayloadJSON, apartment.POIDisplayPayloadJSON,
		nullableStringValue(apartment.RoutePolylineJSON),
		apartment.WorkflowStatus, string(positive), string(warnings), apartment.ShortNote, apartment.DetailedNote,
		apartment.LayoutSpaceRating, apartment.BuildingCommonRating, apartment.StreetNoiseRating, apartment.ValueAfterSeeingRating,
		apartment.MustHaveState, apartment.Confidence, apartment.SearchFitScore, apartment.LocationFit, apartment.ApartmentSpecFit, intPointerValue(apartment.ReviewAdjustment), intPointerValue(apartment.FinalDecisionScore),
		timeValue(apartment.VendorRefreshedAt), timeValue(apartment.GeocodedAt), timeValue(apartment.CommuteRefreshedAt), timeValue(apartment.SubwayRefreshedAt), timeValue(apartment.POIScoringRefreshedAt), timeValue(apartment.POIDisplayRefreshedAt), timeValue(apartment.POIRefreshedAt), timeValue(apartment.ReviewedAt), apartment.RefreshStatus)
	if err != nil {
		return 0, err
	}
	return res.LastInsertId()
}

func (s *Store) SaveApartment(ctx context.Context, apartment *models.Apartment) error {
	start := time.Now()
	var err error
	defer func() {
		observeDB(ctx, "save_apartment", start, err)
		if err == nil {
			writeDBLog(dbLogEvent{
				Level:     "info",
				Component: "data",
				Operation: "save_apartment",
				RequestID: requestIDFromContext(ctx),
				Error:     fmt.Sprintf("apartment %d saved", apartment.ID),
			})
		}
	}()
	positive, _ := json.Marshal(apartment.PositiveTags)
	warnings, _ := json.Marshal(apartment.WarningTags)
	_, err = s.db.ExecContext(ctx, `update apartments set
		address_input=?, address_normalized=?, listing_url=?, source_name=?, source_listing_id=?, rent=?, bedrooms=?, bathrooms=?, square_feet=?,
		elevator=?, laundry=?, doorman=?, live_in_super=?, dishwasher=?, latitude=?, longitude=?,
		google_place_id=?, vendor_payload_json=?, geocode_payload_json='', commute_payload_json=?, subway_payload_json=?, poi_payload_json=?, subway_scoring_payload_json=?, poi_scoring_payload_json=?, poi_display_payload_json=?,
		workflow_status=?, positive_tags_json=?, warning_tags_json=?, short_note=?, detailed_note=?,
		layout_space_rating=?, building_common_rating=?, street_noise_rating=?, value_after_seeing_rating=?,
		must_have_state=?, confidence=?, search_fit_score=?, location_fit=?, apartment_spec_fit=?, review_adjustment=?, final_decision_score=?,
		vendor_refreshed_at=?, geocoded_at=?, commute_refreshed_at=?, subway_refreshed_at=?, poi_scoring_refreshed_at=?, poi_display_refreshed_at=?, poi_refreshed_at=?, reviewed_at=?, route_polyline=?, refresh_status=?
		where id=?`,
		apartment.AddressInput, apartment.AddressNormalized, apartment.ListingURL, apartment.SourceName, apartment.SourceListingID,
		apartment.Rent, apartment.Bedrooms, apartment.Bathrooms, apartment.SquareFeet,
		apartment.Elevator, apartment.Laundry, apartment.Doorman, apartment.LiveInSuper, apartment.Dishwasher,
		apartment.Latitude, apartment.Longitude,
		apartment.GooglePlaceID, apartment.VendorPayloadJSON, apartment.CommutePayloadJSON, apartment.SubwayPayloadJSON, apartment.POIPayloadJSON, apartment.SubwayScoringPayloadJSON, apartment.POIScoringPayloadJSON, apartment.POIDisplayPayloadJSON,
		apartment.WorkflowStatus, string(positive), string(warnings), apartment.ShortNote, apartment.DetailedNote,
		apartment.LayoutSpaceRating, apartment.BuildingCommonRating, apartment.StreetNoiseRating, apartment.ValueAfterSeeingRating,
		apartment.MustHaveState, apartment.Confidence, apartment.SearchFitScore, apartment.LocationFit, apartment.ApartmentSpecFit, intPointerValue(apartment.ReviewAdjustment), intPointerValue(apartment.FinalDecisionScore),
		timeValue(apartment.VendorRefreshedAt), timeValue(apartment.GeocodedAt), timeValue(apartment.CommuteRefreshedAt), timeValue(apartment.SubwayRefreshedAt), timeValue(apartment.POIScoringRefreshedAt), timeValue(apartment.POIDisplayRefreshedAt), timeValue(apartment.POIRefreshedAt), timeValue(apartment.ReviewedAt), nullableStringValue(apartment.RoutePolylineJSON), apartment.RefreshStatus, apartment.ID)
	return err
}

func (s *Store) SetRefreshStatus(ctx context.Context, id int64, status models.RefreshStatus) error {
	start := time.Now()
	var err error
	defer func() {
		observeDB(ctx, "set_refresh_status", start, err)
		if err == nil {
			writeDBLog(dbLogEvent{
				Level:     "info",
				Component: "data",
				Operation: "set_refresh_status",
				RequestID: requestIDFromContext(ctx),
				Error:     fmt.Sprintf("apartment %d → %s", id, status),
			})
		}
	}()
	_, err = s.db.ExecContext(ctx, `update apartments set refresh_status = ? where id = ?`, status, id)
	return err
}

func (s *Store) ResetStalePending(ctx context.Context) error {
	start := time.Now()
	var err error
	defer func() {
		observeDB(ctx, "reset_stale_pending", start, err)
	}()
	res, err := s.db.ExecContext(ctx, `update apartments set refresh_status = ? where refresh_status = ?`, models.RefreshIdle, models.RefreshPending)
	if err != nil {
		return err
	}
	n, _ := res.RowsAffected()
	if n > 0 {
		writeDBLog(dbLogEvent{
			Level:     "info",
			Component: "data",
			Operation: "reset_stale_pending",
			Error:     fmt.Sprintf("%d stale pending apartments reset to idle", n),
		})
	}
	return nil
}

func (s *Store) GetApartment(ctx context.Context, id int64) (*models.Apartment, error) {
	start := time.Now()
	var err error
	defer func() {
		observeDB(ctx, "get_apartment", start, err)
	}()
	row := s.db.QueryRowContext(ctx, `select id, address_input, address_normalized, listing_url, source_name, source_listing_id, rent, bedrooms, bathrooms, square_feet,
		elevator, laundry, doorman, live_in_super, dishwasher, latitude, longitude,
		coalesce(google_place_id,''), vendor_payload_json, geocode_payload_json, commute_payload_json, subway_payload_json, poi_payload_json, subway_scoring_payload_json, poi_scoring_payload_json, poi_display_payload_json,
		route_polyline,
		workflow_status, positive_tags_json, warning_tags_json, short_note, detailed_note,
		layout_space_rating, building_common_rating, street_noise_rating, value_after_seeing_rating,
		must_have_state, confidence, search_fit_score, location_fit, apartment_spec_fit, review_adjustment, final_decision_score,
		vendor_refreshed_at, geocoded_at, commute_refreshed_at, subway_refreshed_at, poi_scoring_refreshed_at, poi_display_refreshed_at, poi_refreshed_at, reviewed_at,
		coalesce(refresh_status,'idle')
		from apartments where id=?`, id)
	apartment, err := scanApartment(row)
	if err != nil {
		if errors.Is(err, sql.ErrNoRows) {
			return nil, ErrNotFound
		}
		return nil, err
	}
	return apartment, nil
}

func (s *Store) ListApartments(ctx context.Context) ([]models.Apartment, error) {
	start := time.Now()
	var err error
	defer func() {
		observeDB(ctx, "list_apartments", start, err)
	}()
	rows, err := s.db.QueryContext(ctx, `select id, address_input, address_normalized, listing_url, source_name, source_listing_id, rent, bedrooms, bathrooms, square_feet,
		elevator, laundry, doorman, live_in_super, dishwasher, latitude, longitude,
		coalesce(google_place_id,''), vendor_payload_json, geocode_payload_json, commute_payload_json, subway_payload_json, poi_payload_json, subway_scoring_payload_json, poi_scoring_payload_json, poi_display_payload_json,
		route_polyline,
		workflow_status, positive_tags_json, warning_tags_json, short_note, detailed_note,
		layout_space_rating, building_common_rating, street_noise_rating, value_after_seeing_rating,
		must_have_state, confidence, search_fit_score, location_fit, apartment_spec_fit, review_adjustment, final_decision_score,
		vendor_refreshed_at, geocoded_at, commute_refreshed_at, subway_refreshed_at, poi_scoring_refreshed_at, poi_display_refreshed_at, poi_refreshed_at, reviewed_at,
		coalesce(refresh_status,'idle')
		from apartments where coalesce(workflow_status,'new') != 'deleted' order by id desc`)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	apartments := make([]models.Apartment, 0)
	for rows.Next() {
		apartment, err := scanApartment(rows)
		if err != nil {
			return nil, err
		}
		apartments = append(apartments, *apartment)
	}
	return apartments, rows.Err()
}

func (s *Store) InsertPOIPoints(ctx context.Context, apartmentID int64, points []models.POIPoint) error {
	start := time.Now()
	var err error
	defer func() {
		observeDB(ctx, "insert_poi_points", start, err)
	}()
	tx, err := s.db.BeginTx(ctx, nil)
	if err != nil {
		return err
	}
	defer func() {
		if err != nil {
			_ = tx.Rollback()
		}
	}()
	if _, err = tx.ExecContext(ctx, `delete from poi_points where apartment_id = ?`, apartmentID); err != nil {
		return err
	}
	if len(points) == 0 {
		return tx.Commit()
	}
	stmt, err := tx.PrepareContext(ctx, `insert into poi_points (
		apartment_id, name, type, latitude, longitude, distance_m, osm_id, google_place_id
	) values (?, ?, ?, ?, ?, ?, ?, ?)`)
	if err != nil {
		return err
	}
	defer stmt.Close()
	for _, point := range points {
		if _, err = stmt.ExecContext(ctx, apartmentID, point.Name, point.Type, point.Latitude, point.Longitude, point.DistanceM, point.OSMID, point.GooglePlaceID); err != nil {
			return err
		}
	}
	return tx.Commit()
}

func (s *Store) GetPOIPoints(ctx context.Context, apartmentID int64) ([]models.POIPoint, error) {
	start := time.Now()
	var err error
	defer func() {
		observeDB(ctx, "get_poi_points", start, err)
	}()
	rows, err := s.db.QueryContext(ctx, `select id, apartment_id, name, type, latitude, longitude, distance_m, osm_id, coalesce(google_place_id,'') from poi_points where apartment_id = ? order by distance_m asc, id asc`, apartmentID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	points := make([]models.POIPoint, 0)
	for rows.Next() {
		var point models.POIPoint
		if err := rows.Scan(&point.ID, &point.ApartmentID, &point.Name, &point.Type, &point.Latitude, &point.Longitude, &point.DistanceM, &point.OSMID, &point.GooglePlaceID); err != nil {
			return nil, err
		}
		points = append(points, point)
	}
	if err := rows.Err(); err != nil {
		return nil, err
	}
	return points, nil
}

func (s *Store) UpdateRoutePolyline(ctx context.Context, apartmentID int64, polylineJSON json.RawMessage) error {
	start := time.Now()
	var err error
	defer func() {
		observeDB(ctx, "update_route_polyline", start, err)
	}()
	value := nullableStringValue(string(polylineJSON))
	if len(polylineJSON) == 0 {
		value = nil
	}
	_, err = s.db.ExecContext(ctx, `update apartments set route_polyline = ? where id = ?`, value, apartmentID)
	return err
}

func (s *Store) GetRoutePolyline(ctx context.Context, apartmentID int64) (json.RawMessage, error) {
	start := time.Now()
	var err error
	defer func() {
		observeDB(ctx, "get_route_polyline", start, err)
	}()
	row := s.db.QueryRowContext(ctx, `select route_polyline from apartments where id = ?`, apartmentID)
	var value sql.NullString
	if err = row.Scan(&value); err != nil {
		return nil, err
	}
	if !value.Valid || strings.TrimSpace(value.String) == "" {
		return nil, nil
	}
	return json.RawMessage(value.String), nil
}

func (s *Store) GetMapData(ctx context.Context) ([]models.MapDataApartment, error) {
	start := time.Now()
	var err error
	defer func() {
		observeDB(ctx, "get_map_data", start, err)
	}()
	apartments, err := s.ListApartments(ctx)
	if err != nil {
		return nil, err
	}
	rows, err := s.db.QueryContext(ctx, `select id, apartment_id, name, type, latitude, longitude, distance_m, osm_id, coalesce(google_place_id,'') from poi_points order by apartment_id asc, distance_m asc, id asc`)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	poiByApartment := map[int64][]models.POIPoint{}
	for rows.Next() {
		var point models.POIPoint
		if err := rows.Scan(&point.ID, &point.ApartmentID, &point.Name, &point.Type, &point.Latitude, &point.Longitude, &point.DistanceM, &point.OSMID, &point.GooglePlaceID); err != nil {
			return nil, err
		}
		poiByApartment[point.ApartmentID] = append(poiByApartment[point.ApartmentID], point)
	}
	if err := rows.Err(); err != nil {
		return nil, err
	}
	result := make([]models.MapDataApartment, 0, len(apartments))
	for _, apartment := range apartments {
		result = append(result, buildMapDataApartment(apartment, poiByApartment[apartment.ID]))
	}
	return result, nil
}

func (s *Store) GetScopedMapData(ctx context.Context, apartmentIDs []int64) (models.MapDataResponse, error) {
	start := time.Now()
	var err error
	defer func() {
		observeDB(ctx, "get_scoped_map_data", start, err)
	}()

	requestedApartmentIDs := normalizeApartmentIDs(apartmentIDs)
	response := models.MapDataResponse{
		Data:                  []models.MapDataApartment{},
		RequestedApartmentIDs: requestedApartmentIDs,
		MissingApartmentIDs:   []int64{},
	}

	if len(requestedApartmentIDs) == 0 {
		return response, nil
	}

	for _, apartmentID := range requestedApartmentIDs {
		apartment, getErr := s.GetApartment(ctx, apartmentID)
		if getErr != nil {
			if errors.Is(getErr, ErrNotFound) {
				response.MissingApartmentIDs = append(response.MissingApartmentIDs, apartmentID)
				continue
			}
			err = getErr
			return response, err
		}

		if !apartmentHasRenderableMapSnapshot(*apartment) {
			response.MissingApartmentIDs = append(response.MissingApartmentIDs, apartmentID)
			continue
		}

		poiPoints, getErr := s.GetPOIPoints(ctx, apartmentID)
		if getErr != nil {
			err = getErr
			return response, err
		}

		response.Data = append(response.Data, buildMapDataApartment(*apartment, poiPoints))
	}

	return response, nil
}

func scanApartment(scanner interface{ Scan(dest ...any) error }) (*models.Apartment, error) {
	var apartment models.Apartment
	var positiveTags, warningTags string
	var vendorAt, geocodeAt, commuteAt, subwayAt, poiScoringAt, poiDisplayAt, poiAt, reviewedAt sql.NullString
	var routePolyline sql.NullString
	var reviewAdjustment, finalDecision int
	var refreshStatus string
	err := scanner.Scan(
		&apartment.ID, &apartment.AddressInput, &apartment.AddressNormalized, &apartment.ListingURL, &apartment.SourceName, &apartment.SourceListingID,
		&apartment.Rent, &apartment.Bedrooms, &apartment.Bathrooms, &apartment.SquareFeet,
		&apartment.Elevator, &apartment.Laundry, &apartment.Doorman, &apartment.LiveInSuper, &apartment.Dishwasher,
		&apartment.Latitude, &apartment.Longitude,
		&apartment.GooglePlaceID,
		&apartment.VendorPayloadJSON, &apartment.GeocodePayloadJSON, &apartment.CommutePayloadJSON, &apartment.SubwayPayloadJSON, &apartment.POIPayloadJSON, &apartment.SubwayScoringPayloadJSON, &apartment.POIScoringPayloadJSON, &apartment.POIDisplayPayloadJSON,
		&routePolyline,
		&apartment.WorkflowStatus, &positiveTags, &warningTags, &apartment.ShortNote, &apartment.DetailedNote,
		&apartment.LayoutSpaceRating, &apartment.BuildingCommonRating, &apartment.StreetNoiseRating, &apartment.ValueAfterSeeingRating,
		&apartment.MustHaveState, &apartment.Confidence, &apartment.SearchFitScore, &apartment.LocationFit, &apartment.ApartmentSpecFit, &reviewAdjustment, &finalDecision,
		&vendorAt, &geocodeAt, &commuteAt, &subwayAt, &poiScoringAt, &poiDisplayAt, &poiAt, &reviewedAt, &refreshStatus,
	)
	if err != nil {
		return nil, err
	}
	apartment.RefreshStatus = models.RefreshStatus(refreshStatus)
	if apartment.RefreshStatus == "" {
		apartment.RefreshStatus = models.RefreshIdle
	}
	_ = json.Unmarshal([]byte(positiveTags), &apartment.PositiveTags)
	_ = json.Unmarshal([]byte(warningTags), &apartment.WarningTags)
	if strings.TrimSpace(apartment.VendorPayloadJSON) != "" {
		var suggestion models.VendorResult
		if err := json.Unmarshal([]byte(apartment.VendorPayloadJSON), &suggestion); err == nil {
			apartment.VendorSuggestion = &suggestion
		}
	}
	apartment.VendorRefreshedAt = parseNullTime(vendorAt)
	apartment.GeocodedAt = parseNullTime(geocodeAt)
	apartment.CommuteRefreshedAt = parseNullTime(commuteAt)
	apartment.SubwayRefreshedAt = parseNullTime(subwayAt)
	apartment.POIScoringRefreshedAt = parseNullTime(poiScoringAt)
	apartment.POIDisplayRefreshedAt = parseNullTime(poiDisplayAt)
	apartment.POIRefreshedAt = parseNullTime(poiAt)
	apartment.ReviewedAt = parseNullTime(reviewedAt)
	if routePolyline.Valid {
		apartment.RoutePolylineJSON = routePolyline.String
	}
	if apartment.LayoutSpaceRating != 0 || apartment.BuildingCommonRating != 0 || apartment.StreetNoiseRating != 0 || apartment.ValueAfterSeeingRating != 0 {
		review := reviewAdjustment
		final := finalDecision
		apartment.ReviewAdjustment = &review
		apartment.FinalDecisionScore = &final
	}
	return &apartment, nil
}

func parseNullTime(value sql.NullString) *time.Time {
	if !value.Valid || value.String == "" {
		return nil
	}
	parsed, err := time.Parse(time.RFC3339, value.String)
	if err != nil {
		return nil
	}
	return &parsed
}

func routePolylineFromJSON(raw string) (models.RoutePolyline, bool) {
	raw = strings.TrimSpace(raw)
	if raw == "" {
		return models.RoutePolyline{}, false
	}
	var polyline models.RoutePolyline
	if err := json.Unmarshal([]byte(raw), &polyline); err != nil {
		return models.RoutePolyline{}, false
	}
	return polyline, true
}

func commuteMinutesFromJSON(raw string) int {
	raw = strings.TrimSpace(raw)
	if raw == "" {
		return 0
	}
	var result models.CommuteResult
	if err := json.Unmarshal([]byte(raw), &result); err != nil {
		return 0
	}
	return result.Minutes
}

func buildMapDataApartment(apartment models.Apartment, poiPoints []models.POIPoint) models.MapDataApartment {
	finalDecision := 0
	if apartment.FinalDecisionScore != nil {
		finalDecision = *apartment.FinalDecisionScore
	}

	item := models.MapDataApartment{
		ID:                    apartment.ID,
		AddressInput:          apartment.AddressInput,
		Latitude:              apartment.Latitude,
		Longitude:             apartment.Longitude,
		GooglePlaceID:         apartment.GooglePlaceID,
		FinalDecisionScore:    finalDecision,
		CommuteMinutes:        commuteMinutesFromJSON(apartment.CommutePayloadJSON),
		POIDisplayRefreshedAt: apartment.POIDisplayRefreshedAt,
		CommuteRefreshedAt:    apartment.CommuteRefreshedAt,
		GeocodedAt:            apartment.GeocodedAt,
		POIPoints:             poiPoints,
	}
	if len(item.POIPoints) == 0 {
		item.POIPoints = []models.POIPoint{}
	}
	if route, ok := routePolylineFromJSON(apartment.RoutePolylineJSON); ok {
		item.RoutePolyline = &route
	}

	return item
}

func apartmentHasRenderableMapSnapshot(apartment models.Apartment) bool {
	return isFiniteCoordinate(apartment.Latitude) &&
		isFiniteCoordinate(apartment.Longitude) &&
		apartment.Latitude != 0 &&
		apartment.Longitude != 0
}

func isFiniteCoordinate(value float64) bool {
	return !math.IsNaN(value) && !math.IsInf(value, 0)
}

func normalizeApartmentIDs(apartmentIDs []int64) []int64 {
	normalized := make([]int64, 0, len(apartmentIDs))
	seen := make(map[int64]struct{}, len(apartmentIDs))
	for _, apartmentID := range apartmentIDs {
		if apartmentID <= 0 {
			continue
		}
		if _, ok := seen[apartmentID]; ok {
			continue
		}
		seen[apartmentID] = struct{}{}
		normalized = append(normalized, apartmentID)
	}
	return normalized
}

func timeValue(value *time.Time) any {
	if value == nil {
		return nil
	}
	return value.UTC().Format(time.RFC3339)
}

func nullableStringValue(value string) any {
	if strings.TrimSpace(value) == "" {
		return nil
	}
	return value
}

func intPointerValue(value *int) int {
	if value == nil {
		return 0
	}
	return *value
}

func boolToInt(value bool) int {
	if value {
		return 1
	}
	return 0
}

var ErrNotFound = errors.New("not found")

func ParseID(value string) (int64, error) {
	var id int64
	_, err := fmt.Sscan(value, &id)
	return id, err
}

func observeDB(ctx context.Context, operation string, start time.Time, err error) {
	status := "ok"
	if err != nil {
		status = "error"
		writeDBLog(dbLogEvent{
			Level:      "error",
			Component:  "data",
			Operation:  operation,
			RequestID:  requestIDFromContext(ctx),
			DurationMS: time.Since(start).Milliseconds(),
			Error:      err.Error(),
		})
	}
	labels := map[string]string{"operation": operation, "status": status}
	dbMetrics.observeCounter("nycmetrostay_db_operations_total", labels)
	dbMetrics.observeDuration("nycmetrostay_db_operation_duration_seconds", labels, time.Since(start))
}

func requestIDFromContext(ctx context.Context) string {
	value := ctx.Value(requestIDContextKey)
	if text, ok := value.(string); ok {
		return text
	}
	return ""
}

func writeDBLog(entry dbLogEvent) {
	encoded, err := json.Marshal(entry)
	if err != nil {
		return
	}
	_, _ = os.Stdout.Write(append(encoded, '\n'))
}

func MetricsText() string {
	return dbMetrics.render("nycmetrostay_db_operations_total", "SQLite operation counts by operation and status") +
		dbMetrics.renderDuration("nycmetrostay_db_operation_duration_seconds", "SQLite operation latency in seconds")
}

func (r *dbMetricRegistry) observeCounter(name string, labels map[string]string) {
	r.mu.Lock()
	defer r.mu.Unlock()
	r.counts[metricKey(name, labels)]++
}

func (r *dbMetricRegistry) observeDuration(name string, labels map[string]string, duration time.Duration) {
	r.mu.Lock()
	defer r.mu.Unlock()
	key := metricKey(name, labels)
	r.durationCnts[key]++
	r.durationSums[key] += duration.Seconds()
}

func (r *dbMetricRegistry) render(baseName string, help string) string {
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

func (r *dbMetricRegistry) renderDuration(baseName string, help string) string {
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
