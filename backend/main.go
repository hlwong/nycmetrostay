package main

import (
	"encoding/json"
	"log"
	"net/http"
	"os"

	"nycmetrostay/backend/internal/app"
)

type startupLog struct {
	Level     string `json:"level"`
	Component string `json:"component"`
	Operation string `json:"operation"`
	Message   string `json:"message,omitempty"`
	Address   string `json:"address,omitempty"`
	Error     string `json:"error,omitempty"`
}

func main() {
	cfg := app.LoadConfig()
	server, err := app.NewServer(cfg)
	if err != nil {
		writeStartupLog(startupLog{Level: "error", Component: "main", Operation: "create_server", Error: err.Error()})
		os.Exit(1)
	}

	writeStartupLog(startupLog{Level: "info", Component: "main", Operation: "listen", Message: "backend listening", Address: cfg.Address})
	if err := server.ListenAndServe(); err != nil {
		if err != http.ErrServerClosed {
			writeStartupLog(startupLog{Level: "error", Component: "main", Operation: "listen", Error: err.Error()})
			os.Exit(1)
		}
	}
}

func writeStartupLog(entry startupLog) {
	encoded, err := json.Marshal(entry)
	if err != nil {
		log.Print("startup log serialization failed")
		return
	}
	_, _ = os.Stdout.Write(append(encoded, '\n'))
}
