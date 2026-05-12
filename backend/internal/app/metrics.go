package app

import (
	"time"

	"github.com/prometheus/client_golang/prometheus"

	"nycmetrostay/backend/internal/metrics"
)

func observeHTTP(route, method, status string, duration time.Duration) {
	labels := prometheus.Labels{"method": method, "route": route, "status": status}
	metrics.HTTPRequestsTotal.With(labels).Inc()
	metrics.HTTPRequestDuration.With(labels).Observe(duration.Seconds())
}

func observeFrontendTelemetry(flow, outcome string) {
	metrics.FrontendTelemetryTotal.With(prometheus.Labels{"flow": flow, "outcome": outcome}).Inc()
}
