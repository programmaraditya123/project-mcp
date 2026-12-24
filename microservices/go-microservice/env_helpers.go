package main

import (
	"errors"
	"fmt"
	"os"
	"strconv"
	"strings"
	"time"

	"github.com/joho/godotenv"
)

const (
	defaultPort = 8080
	minPort     = 1
	maxPort     = 65535
)

func loadDotEnvIfExists(path string) error {
	if strings.TrimSpace(path) == "" {
		return nil
	}
	if _, err := os.Stat(path); err != nil {
		if errors.Is(err, os.ErrNotExist) {
			return nil
		}
		return fmt.Errorf("stat env file %q: %w", path, err)
	}
	if err := godotenv.Load(path); err != nil {
		return fmt.Errorf("load env file %q: %w", path, err)
	}
	return nil
}

func envString(key, fallback string) string {
	if val, ok := os.LookupEnv(key); ok {
		return strings.TrimSpace(val)
	}
	return fallback
}

func envInt(key string, fallback, minVal, maxVal int) (int, error) {
	raw := envString(key, "")
	if raw == "" {
		return fallback, nil
	}
	val, err := strconv.Atoi(raw)
	if err != nil || val < minVal || val > maxVal {
		return 0, fmt.Errorf("%s must be an integer between %d and %d", key, minVal, maxVal)
	}
	return val, nil
}

func envDurationSeconds(key string, fallback int) (time.Duration, error) {
	seconds, err := envInt(key, fallback, 1, 300)
	if err != nil {
		return 0, err
	}
	return time.Duration(seconds) * time.Second, nil
}

func envCSV(key string) []string {
	raw := envString(key, "")
	if raw == "" {
		return nil
	}
	parts := strings.Split(raw, ",")
	out := make([]string, 0, len(parts))
	for _, p := range parts {
		if trimmed := strings.TrimSpace(p); trimmed != "" {
			out = append(out, trimmed)
		}
	}
	return out
}

func resolvePort() (int, error) {
	return resolvePortFromEnv("X_ZOHO_CATALYST_LISTEN_PORT", "PORT")
}
