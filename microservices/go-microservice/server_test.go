package main

import (
	"encoding/json"
	"io"
	"log/slog"
	"net/http"
	"net/http/httptest"
	"testing"
)

func testConfig() Config {
	return Config{
		ServiceName:    "go-microservice",
		Environment:    "test",
		Host:           "127.0.0.1",
		Port:           8080,
		InternalSecret: "super-secret-internal-token",
	}
}

func testLogger() *slog.Logger {
	return slog.New(slog.NewJSONHandler(io.Discard, nil))
}

func TestHealthRoutesAndHeaders(t *testing.T) {
	router := newRouter(testConfig(), testLogger())
	for _, path := range []string{"/", "/health", "/api/v1/health", "/api/v1/live", "/api/hello"} {
		req := httptest.NewRequest(http.MethodGet, path, nil)
		req.Header.Set(requestIDHeader, "req-123")
		rec := httptest.NewRecorder()
		router.ServeHTTP(rec, req)
		if rec.Code != http.StatusOK {
			t.Fatalf("%s returned %d", path, rec.Code)
		}
		if rec.Header().Get(requestIDHeader) != "req-123" {
			t.Fatalf("expected echoed request id on %s", path)
		}
		if rec.Header().Get("X-Content-Type-Options") != "nosniff" {
			t.Fatalf("missing security header on %s", path)
		}
		var body HealthResponse
		if err := json.Unmarshal(rec.Body.Bytes(), &body); err != nil {
			t.Fatalf("decode json on %s: %v", path, err)
		}
		if body.Status != "ok" || body.RequestID != "req-123" {
			t.Fatalf("unexpected body on %s: %+v", path, body)
		}
	}
}

func TestNotFoundMethodNotAllowedAndAuth(t *testing.T) {
	router := newRouter(testConfig(), testLogger())
	nf := httptest.NewRecorder()
	router.ServeHTTP(nf, httptest.NewRequest(http.MethodGet, "/missing", nil))
	if nf.Code != http.StatusNotFound || nf.Header().Get(requestIDHeader) == "" {
		t.Fatalf("unexpected 404: code=%d reqID=%s", nf.Code, nf.Header().Get(requestIDHeader))
	}
	mna := httptest.NewRecorder()
	router.ServeHTTP(mna, httptest.NewRequest(http.MethodPost, "/health", nil))
	if mna.Code != http.StatusMethodNotAllowed {
		t.Fatalf("expected 405, got %d", mna.Code)
	}
	protected := internalAuthMiddleware("secret-abc")(http.HandlerFunc(func(w http.ResponseWriter, _ *http.Request) {
		w.WriteHeader(http.StatusNoContent)
	}))
	unauth := httptest.NewRecorder()
	protected.ServeHTTP(unauth, httptest.NewRequest(http.MethodGet, "/", nil))
	if unauth.Code != http.StatusUnauthorized {
		t.Fatalf("expected 401, got %d", unauth.Code)
	}
	okReq := httptest.NewRequest(http.MethodGet, "/", nil)
	okReq.Header.Set(internalSecretHdr, "secret-abc")
	okRec := httptest.NewRecorder()
	protected.ServeHTTP(okRec, okReq)
	if okRec.Code != http.StatusNoContent {
		t.Fatalf("expected 204, got %d", okRec.Code)
	}
}
