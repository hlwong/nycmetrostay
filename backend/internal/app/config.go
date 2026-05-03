package app

import (
	"os"
	"path/filepath"
	"strconv"
)

type Config struct {
	Address                   string
	FrontendOrigin            string
	DatabasePath              string
	GeoapifyAPIKey            string
	GoogleMapsAPIKey          string
	OpenRouteServiceKey       string
	RentCastAPIKey            string
	RentCastEnrichmentEnabled bool
}

func LoadConfig() Config {
	wd, _ := os.Getwd()
	dbPath := envOr("DATABASE_PATH", filepath.Join(wd, "data", "nycmetrostay.db"))
	return Config{
		Address:                   envOr("BACKEND_ADDRESS", ":8000"),
		FrontendOrigin:            envOr("FRONTEND_ORIGIN", "http://localhost:5173"),
		DatabasePath:              dbPath,
		GeoapifyAPIKey:            os.Getenv("GEOAPIFY_API_KEY"),
		GoogleMapsAPIKey:          os.Getenv("GOOGLE_MAPS_API_KEY"),
		OpenRouteServiceKey:       os.Getenv("OPENROUTESERVICE_API_KEY"),
		RentCastAPIKey:            os.Getenv("RENTCAST_API_KEY"),
		RentCastEnrichmentEnabled: envBool("RENTCAST_ENRICHMENT_ENABLED", false),
	}
}

func envOr(key, fallback string) string {
	if value := os.Getenv(key); value != "" {
		return value
	}
	return fallback
}

func envBool(key string, fallback bool) bool {
	value := os.Getenv(key)
	if value == "" {
		return fallback
	}
	parsed, err := strconv.ParseBool(value)
	if err != nil {
		return fallback
	}
	return parsed
}
