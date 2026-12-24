package main

import (
	"encoding/json"
	"log/slog"
	"net/http"

	"github.com/go-chi/chi/v5"
)

const liveMessage = "your go microservice is live"

type HealthResponse struct {
	Status              string `json:"status"`
	Service             string `json:"service"`
	Environment         string `json:"environment"`
	Message             string `json:"message"`
	RequestID           string `json:"request_id,omitempty"`
	CassandraConfigured bool   `json:"cassandra_configured"`
	AstraConfigured     bool   `json:"astra_configured"`
}

type ErrorResponse struct {
	Error     string `json:"error"`
	Message   string `json:"message"`
	RequestID string `json:"request_id,omitempty"`
}

func writeJSON(w http.ResponseWriter, status int, payload any) {
	w.Header().Set("Content-Type", "application/json; charset=utf-8")
	w.WriteHeader(status)
	_ = json.NewEncoder(w).Encode(payload)
}

func jsonErrorHandler(status int, code, msg string) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		writeJSON(w, status, ErrorResponse{Error: code, Message: msg, RequestID: requestIDFromContext(r.Context())})
	}
}

func buildHealthHandler(cfg Config) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		writeJSON(w, http.StatusOK, HealthResponse{
			Status: "ok", Service: cfg.ServiceName, Environment: cfg.Environment,
			Message: liveMessage, RequestID: requestIDFromContext(r.Context()),
			CassandraConfigured: cfg.CassandraConfigured(), AstraConfigured: cfg.AstraConfigured(),
		})
	}
}

func newRouter(cfg Config, logger *slog.Logger) http.Handler {
	r := chi.NewRouter()
	r.Use(requestIDMiddleware, securityHeadersMiddleware, accessLogMiddleware(logger), recovererMiddleware(logger))
	health := buildHealthHandler(cfg)
	for _, route := range []string{"/", "/health", "/api/v1/health", "/api/v1/live", "/api/hello"} {
		r.Get(route, health)
	}
	r.NotFound(jsonErrorHandler(http.StatusNotFound, "NOT_FOUND", "Route not found"))
	r.MethodNotAllowed(jsonErrorHandler(http.StatusMethodNotAllowed, "METHOD_NOT_ALLOWED", "Method not allowed"))
	return r
}

func newHTTPServer(cfg Config, handler http.Handler) *http.Server {
	return &http.Server{
		Addr: cfg.Addr(), Handler: handler,
		ReadHeaderTimeout: cfg.ReadTimeout, ReadTimeout: cfg.ReadTimeout,
		WriteTimeout: cfg.WriteTimeout, IdleTimeout: cfg.IdleTimeout,
		MaxHeaderBytes: 1 << 20,
	}
}
