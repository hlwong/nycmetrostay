package app

import (
	"os"
	"path/filepath"
)

type Config struct {
	Address             string
	FrontendOrigin      string
	DatabasePath        string
	GeoapifyAPIKey      string
	GoogleMapsAPIKey    string
	OpenRouteServiceKey string
	RentCastAPIKey      string
}

func LoadConfig() Config {
	wd, _ := os.Getwd()
	dbPath := envOr("DATABASE_PATH", filepath.Join(wd, "data", "nycmetrostay.db"))
	return Config{
		Address:             envOr("BACKEND_ADDRESS", ":8080"),
		FrontendOrigin:      envOr("FRONTEND_ORIGIN", "http://localhost:5173"),
		DatabasePath:        dbPath,
		GeoapifyAPIKey:      os.Getenv("GEOAPIFY_API_KEY"),
		GoogleMapsAPIKey:    os.Getenv("GOOGLE_MAPS_API_KEY"),
		OpenRouteServiceKey: os.Getenv("OPENROUTESERVICE_API_KEY"),
		RentCastAPIKey:      os.Getenv("RENTCAST_API_KEY"),
	}
}

func envOr(key, fallback string) string {
	if value := os.Getenv(key); value != "" {
		return value
	}
	return fallback
}
