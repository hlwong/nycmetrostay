package data

import (
	"context"
	"database/sql"
	"encoding/json"
	"errors"
	"fmt"
	"os"
	"path/filepath"
	"strings"
	"time"

	_ "modernc.org/sqlite"

	"nycmetrostay/backend/internal/models"
)

type Store struct {
	db *sql.DB
}

func Open(path string) (*Store, error) {
	if err := os.MkdirAll(filepath.Dir(path), 0o755); err != nil {
		return nil, err
	}
	db, err := sql.Open("sqlite", path)
	if err != nil {
		return nil, err
	}
	store := &Store{db: db}
	if err := store.migrate(context.Background()); err != nil {
		return nil, err
	}
	if err := store.ensurePreferences(context.Background()); err != nil {
		return nil, err
	}
	return store, nil
}

func (s *Store) Close() error { return s.db.Close() }

func (s *Store) migrate(ctx context.Context) error {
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
			reviewed_at text
		);`,
		`create table if not exists preferences (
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
	}
	for _, stmt := range stmts {
		if _, err := s.db.ExecContext(ctx, stmt); err != nil {
			return err
		}
	}
	for _, stmt := range []string{
		`alter table apartments add column subway_scoring_payload_json text not null default ''`,
		`alter table apartments add column poi_scoring_payload_json text not null default ''`,
		`alter table apartments add column poi_display_payload_json text not null default ''`,
		`alter table apartments add column poi_scoring_refreshed_at text`,
		`alter table apartments add column poi_display_refreshed_at text`,
	} {
		if err := s.execIfMissingColumn(ctx, "apartments", stmt); err != nil {
			return err
		}
	}
	return nil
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

func (s *Store) ensurePreferences(ctx context.Context) error {
	var count int
	if err := s.db.QueryRowContext(ctx, `select count(*) from preferences where id = 1`).Scan(&count); err != nil {
		return err
	}
	if count > 0 {
		return nil
	}
	prefs := models.DefaultPreferences()
	return s.SavePreferences(ctx, prefs)
}

func (s *Store) SavePreferences(ctx context.Context, prefs models.Preferences) error {
	_, err := s.db.ExecContext(ctx, `insert into preferences (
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

func (s *Store) GetPreferences(ctx context.Context) (models.Preferences, error) {
	row := s.db.QueryRowContext(ctx, `select budget_min, budget_max, square_feet_min, square_feet_ideal, bedrooms_min, bedrooms_max, bathrooms_min, bathrooms_max,
		elevator_importance, laundry_importance, laundry_in_unit_preferred, doorman_importance, live_in_super_importance, dishwasher_importance,
		poi_radius_miles, commute_destination, commute_arrive_by_hour, commute_arrive_by_minute from preferences where id = 1`)
	prefs := models.Preferences{}
	var laundryPref int
	err := row.Scan(&prefs.BudgetMin, &prefs.BudgetMax, &prefs.SquareFeetMin, &prefs.SquareFeetIdeal, &prefs.BedroomsMin, &prefs.BedroomsMax,
		&prefs.BathroomsMin, &prefs.BathroomsMax, &prefs.ElevatorImportance, &prefs.LaundryImportance, &laundryPref,
		&prefs.DoormanImportance, &prefs.LiveInSuperImportance, &prefs.DishwasherImportance, &prefs.POIRadiusMiles,
		&prefs.CommuteDestination, &prefs.CommuteArriveByHour, &prefs.CommuteArriveByMinute)
	prefs.LaundryInUnitPreferred = laundryPref == 1
	return prefs, err
}

func (s *Store) CreateApartment(ctx context.Context, apartment *models.Apartment) (int64, error) {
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
	res, err := s.db.ExecContext(ctx, `insert into apartments (
		address_input, address_normalized, listing_url, source_name, source_listing_id, rent, bedrooms, bathrooms, square_feet,
		elevator, laundry, doorman, live_in_super, dishwasher, latitude, longitude,
		vendor_payload_json, geocode_payload_json, commute_payload_json, subway_payload_json, poi_payload_json, subway_scoring_payload_json, poi_scoring_payload_json, poi_display_payload_json,
		workflow_status, positive_tags_json, warning_tags_json, short_note, detailed_note,
		layout_space_rating, building_common_rating, street_noise_rating, value_after_seeing_rating,
		must_have_state, confidence, search_fit_score, location_fit, apartment_spec_fit, review_adjustment, final_decision_score,
		vendor_refreshed_at, geocoded_at, commute_refreshed_at, subway_refreshed_at, poi_scoring_refreshed_at, poi_display_refreshed_at, poi_refreshed_at, reviewed_at
	) values (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
		apartment.AddressInput, apartment.AddressNormalized, apartment.ListingURL, apartment.SourceName, apartment.SourceListingID,
		apartment.Rent, apartment.Bedrooms, apartment.Bathrooms, apartment.SquareFeet,
		apartment.Elevator, apartment.Laundry, apartment.Doorman, apartment.LiveInSuper, apartment.Dishwasher,
		apartment.Latitude, apartment.Longitude,
		apartment.VendorPayloadJSON, apartment.GeocodePayloadJSON, apartment.CommutePayloadJSON, apartment.SubwayPayloadJSON, apartment.POIPayloadJSON, apartment.SubwayScoringPayloadJSON, apartment.POIScoringPayloadJSON, apartment.POIDisplayPayloadJSON,
		apartment.WorkflowStatus, string(positive), string(warnings), apartment.ShortNote, apartment.DetailedNote,
		apartment.LayoutSpaceRating, apartment.BuildingCommonRating, apartment.StreetNoiseRating, apartment.ValueAfterSeeingRating,
		apartment.MustHaveState, apartment.Confidence, apartment.SearchFitScore, apartment.LocationFit, apartment.ApartmentSpecFit, intPointerValue(apartment.ReviewAdjustment), intPointerValue(apartment.FinalDecisionScore),
		timeValue(apartment.VendorRefreshedAt), timeValue(apartment.GeocodedAt), timeValue(apartment.CommuteRefreshedAt), timeValue(apartment.SubwayRefreshedAt), timeValue(apartment.POIScoringRefreshedAt), timeValue(apartment.POIDisplayRefreshedAt), timeValue(apartment.POIRefreshedAt), timeValue(apartment.ReviewedAt))
	if err != nil {
		return 0, err
	}
	return res.LastInsertId()
}

func (s *Store) SaveApartment(ctx context.Context, apartment *models.Apartment) error {
	positive, _ := json.Marshal(apartment.PositiveTags)
	warnings, _ := json.Marshal(apartment.WarningTags)
	_, err := s.db.ExecContext(ctx, `update apartments set
		address_input=?, address_normalized=?, listing_url=?, source_name=?, source_listing_id=?, rent=?, bedrooms=?, bathrooms=?, square_feet=?,
		elevator=?, laundry=?, doorman=?, live_in_super=?, dishwasher=?, latitude=?, longitude=?,
		vendor_payload_json=?, geocode_payload_json=?, commute_payload_json=?, subway_payload_json=?, poi_payload_json=?, subway_scoring_payload_json=?, poi_scoring_payload_json=?, poi_display_payload_json=?,
		workflow_status=?, positive_tags_json=?, warning_tags_json=?, short_note=?, detailed_note=?,
		layout_space_rating=?, building_common_rating=?, street_noise_rating=?, value_after_seeing_rating=?,
		must_have_state=?, confidence=?, search_fit_score=?, location_fit=?, apartment_spec_fit=?, review_adjustment=?, final_decision_score=?,
		vendor_refreshed_at=?, geocoded_at=?, commute_refreshed_at=?, subway_refreshed_at=?, poi_scoring_refreshed_at=?, poi_display_refreshed_at=?, poi_refreshed_at=?, reviewed_at=?
		where id=?`,
		apartment.AddressInput, apartment.AddressNormalized, apartment.ListingURL, apartment.SourceName, apartment.SourceListingID,
		apartment.Rent, apartment.Bedrooms, apartment.Bathrooms, apartment.SquareFeet,
		apartment.Elevator, apartment.Laundry, apartment.Doorman, apartment.LiveInSuper, apartment.Dishwasher,
		apartment.Latitude, apartment.Longitude,
		apartment.VendorPayloadJSON, apartment.GeocodePayloadJSON, apartment.CommutePayloadJSON, apartment.SubwayPayloadJSON, apartment.POIPayloadJSON, apartment.SubwayScoringPayloadJSON, apartment.POIScoringPayloadJSON, apartment.POIDisplayPayloadJSON,
		apartment.WorkflowStatus, string(positive), string(warnings), apartment.ShortNote, apartment.DetailedNote,
		apartment.LayoutSpaceRating, apartment.BuildingCommonRating, apartment.StreetNoiseRating, apartment.ValueAfterSeeingRating,
		apartment.MustHaveState, apartment.Confidence, apartment.SearchFitScore, apartment.LocationFit, apartment.ApartmentSpecFit, intPointerValue(apartment.ReviewAdjustment), intPointerValue(apartment.FinalDecisionScore),
		timeValue(apartment.VendorRefreshedAt), timeValue(apartment.GeocodedAt), timeValue(apartment.CommuteRefreshedAt), timeValue(apartment.SubwayRefreshedAt), timeValue(apartment.POIScoringRefreshedAt), timeValue(apartment.POIDisplayRefreshedAt), timeValue(apartment.POIRefreshedAt), timeValue(apartment.ReviewedAt), apartment.ID)
	return err
}

func (s *Store) GetApartment(ctx context.Context, id int64) (*models.Apartment, error) {
	row := s.db.QueryRowContext(ctx, `select id, address_input, address_normalized, listing_url, source_name, source_listing_id, rent, bedrooms, bathrooms, square_feet,
		elevator, laundry, doorman, live_in_super, dishwasher, latitude, longitude,
		vendor_payload_json, geocode_payload_json, commute_payload_json, subway_payload_json, poi_payload_json, subway_scoring_payload_json, poi_scoring_payload_json, poi_display_payload_json,
		workflow_status, positive_tags_json, warning_tags_json, short_note, detailed_note,
		layout_space_rating, building_common_rating, street_noise_rating, value_after_seeing_rating,
		must_have_state, confidence, search_fit_score, location_fit, apartment_spec_fit, review_adjustment, final_decision_score,
		vendor_refreshed_at, geocoded_at, commute_refreshed_at, subway_refreshed_at, poi_scoring_refreshed_at, poi_display_refreshed_at, poi_refreshed_at, reviewed_at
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
	rows, err := s.db.QueryContext(ctx, `select id, address_input, address_normalized, listing_url, source_name, source_listing_id, rent, bedrooms, bathrooms, square_feet,
		elevator, laundry, doorman, live_in_super, dishwasher, latitude, longitude,
		vendor_payload_json, geocode_payload_json, commute_payload_json, subway_payload_json, poi_payload_json, subway_scoring_payload_json, poi_scoring_payload_json, poi_display_payload_json,
		workflow_status, positive_tags_json, warning_tags_json, short_note, detailed_note,
		layout_space_rating, building_common_rating, street_noise_rating, value_after_seeing_rating,
		must_have_state, confidence, search_fit_score, location_fit, apartment_spec_fit, review_adjustment, final_decision_score,
		vendor_refreshed_at, geocoded_at, commute_refreshed_at, subway_refreshed_at, poi_scoring_refreshed_at, poi_display_refreshed_at, poi_refreshed_at, reviewed_at
		from apartments order by id desc`)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	var apartments []models.Apartment
	for rows.Next() {
		apartment, err := scanApartment(rows)
		if err != nil {
			return nil, err
		}
		apartments = append(apartments, *apartment)
	}
	return apartments, rows.Err()
}

func scanApartment(scanner interface{ Scan(dest ...any) error }) (*models.Apartment, error) {
	var apartment models.Apartment
	var positiveTags, warningTags string
	var vendorAt, geocodeAt, commuteAt, subwayAt, poiScoringAt, poiDisplayAt, poiAt, reviewedAt sql.NullString
	var reviewAdjustment, finalDecision int
	err := scanner.Scan(
		&apartment.ID, &apartment.AddressInput, &apartment.AddressNormalized, &apartment.ListingURL, &apartment.SourceName, &apartment.SourceListingID,
		&apartment.Rent, &apartment.Bedrooms, &apartment.Bathrooms, &apartment.SquareFeet,
		&apartment.Elevator, &apartment.Laundry, &apartment.Doorman, &apartment.LiveInSuper, &apartment.Dishwasher,
		&apartment.Latitude, &apartment.Longitude,
		&apartment.VendorPayloadJSON, &apartment.GeocodePayloadJSON, &apartment.CommutePayloadJSON, &apartment.SubwayPayloadJSON, &apartment.POIPayloadJSON, &apartment.SubwayScoringPayloadJSON, &apartment.POIScoringPayloadJSON, &apartment.POIDisplayPayloadJSON,
		&apartment.WorkflowStatus, &positiveTags, &warningTags, &apartment.ShortNote, &apartment.DetailedNote,
		&apartment.LayoutSpaceRating, &apartment.BuildingCommonRating, &apartment.StreetNoiseRating, &apartment.ValueAfterSeeingRating,
		&apartment.MustHaveState, &apartment.Confidence, &apartment.SearchFitScore, &apartment.LocationFit, &apartment.ApartmentSpecFit, &reviewAdjustment, &finalDecision,
		&vendorAt, &geocodeAt, &commuteAt, &subwayAt, &poiScoringAt, &poiDisplayAt, &poiAt, &reviewedAt,
	)
	if err != nil {
		return nil, err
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

func timeValue(value *time.Time) any {
	if value == nil {
		return nil
	}
	return value.UTC().Format(time.RFC3339)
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
