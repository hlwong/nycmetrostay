// Package metrics provides Prometheus metric vectors shared across the application.
// All metrics are auto-registered via promauto so promhttp.Handler() picks them up.
package metrics

import (
	"github.com/prometheus/client_golang/prometheus"
	"github.com/prometheus/client_golang/prometheus/promauto"
)

// --- HTTP ---

var (
	HTTPRequestsTotal = promauto.NewCounterVec(prometheus.CounterOpts{
		Name: "nycmetrostay_http_requests_total",
		Help: "HTTP request counts by method, route, and status class.",
	}, []string{"method", "route", "status"})

	HTTPRequestDuration = promauto.NewHistogramVec(prometheus.HistogramOpts{
		Name:    "nycmetrostay_http_request_duration_seconds",
		Help:    "HTTP request latency in seconds.",
		Buckets: prometheus.DefBuckets,
	}, []string{"method", "route", "status"})
)

// --- DB ---

var (
	DBOperationsTotal = promauto.NewCounterVec(prometheus.CounterOpts{
		Name: "nycmetrostay_db_operations_total",
		Help: "SQLite operation counts by operation and status.",
	}, []string{"operation", "status"})

	DBOperationDuration = promauto.NewHistogramVec(prometheus.HistogramOpts{
		Name:    "nycmetrostay_db_operation_duration_seconds",
		Help:    "SQLite operation latency in seconds.",
		Buckets: prometheus.DefBuckets,
	}, []string{"operation", "status"})
)

// --- Provider ---

var (
	ProviderCallsTotal = promauto.NewCounterVec(prometheus.CounterOpts{
		Name: "nycmetrostay_provider_calls_total",
		Help: "Outbound provider call counts by provider, operation, and status.",
	}, []string{"provider", "operation", "status"})

	ProviderCallDuration = promauto.NewHistogramVec(prometheus.HistogramOpts{
		Name:    "nycmetrostay_provider_call_duration_seconds",
		Help:    "Outbound provider call latency in seconds.",
		Buckets: prometheus.DefBuckets,
	}, []string{"provider", "operation", "status"})
)

// --- Frontend Telemetry ---

var (
	FrontendTelemetryTotal = promauto.NewCounterVec(prometheus.CounterOpts{
		Name: "nycmetrostay_frontend_telemetry_total",
		Help: "Frontend telemetry events by flow and outcome.",
	}, []string{"flow", "outcome"})
)

// --- RentCast ---

var (
	RentCastAPICallsTotal = promauto.NewCounterVec(prometheus.CounterOpts{
		Name: "nycmetrostay_rentcast_api_calls_total",
		Help: "Cumulative RentCast API calls by endpoint (properties or avm) and status.",
	}, []string{"endpoint", "status"})
)
