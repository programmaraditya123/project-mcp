package main

import (
	"os"
	"path/filepath"
	"testing"
)

func unsetEnv(t *testing.T, keys ...string) {
	t.Helper()
	for _, key := range keys {
		prev, existed := os.LookupEnv(key)
		_ = os.Unsetenv(key)
		k, p, ex := key, prev, existed
		t.Cleanup(func() {
			if ex {
				_ = os.Setenv(k, p)
			} else {
				_ = os.Unsetenv(k)
			}
		})
	}
}

func TestLoadConfigFromEnvFile(t *testing.T) {
	unsetEnv(t, "X_ZOHO_CATALYST_LISTEN_PORT", "PORT", "ENVIRONMENT", "CASSANDRA_HOSTS")
	path := filepath.Join(t.TempDir(), ".env")
	if err := os.WriteFile(path, []byte("PORT=9091\nENVIRONMENT=staging\nCASSANDRA_HOSTS=node1, node2\n"), 0o600); err != nil {
		t.Fatalf("write temp env: %v", err)
	}
	cfg, err := LoadConfig(path)
	if err != nil {
		t.Fatalf("unexpected error: %v", err)
	}
	if cfg.Port != 9091 || cfg.Environment != "staging" || !cfg.CassandraConfigured() || len(cfg.Cassandra.Hosts) != 2 {
		t.Fatalf("unexpected config: port=%d env=%s hosts=%v", cfg.Port, cfg.Environment, cfg.Cassandra.Hosts)
	}
}

func TestCatalystPortOverridesPort(t *testing.T) {
	t.Setenv("X_ZOHO_CATALYST_LISTEN_PORT", "7777")
	t.Setenv("PORT", "8080")
	cfg, err := LoadConfig(filepath.Join(t.TempDir(), "missing.env"))
	if err != nil || cfg.Port != 7777 {
		t.Fatalf("expected catalyst port 7777, got %d (err=%v)", cfg.Port, err)
	}
}

func TestLoadConfigValidationErrors(t *testing.T) {
	cases := []struct {
		name string
		envs map[string]string
	}{
		{"invalid port", map[string]string{"PORT": "99999"}},
		{"weak prod secret", map[string]string{"ENVIRONMENT": "production", "INTERNAL_SERVICE_SECRET": devPlaceholderSecret}},
		{"half cassandra creds", map[string]string{"CASSANDRA_USERNAME": "alice", "CASSANDRA_PASSWORD": ""}},
		{"half astra creds", map[string]string{"ASTRA_DB_API_ENDPOINT": "https://astra.example", "ASTRA_DB_APPLICATION_TOKEN": ""}},
	}
	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			unsetEnv(t, "X_ZOHO_CATALYST_LISTEN_PORT", "CASSANDRA_USERNAME", "CASSANDRA_PASSWORD", "ASTRA_DB_API_ENDPOINT", "ASTRA_DB_APPLICATION_TOKEN")
			t.Setenv("PORT", "8080")
			t.Setenv("ENVIRONMENT", "development")
			for k, v := range tc.envs {
				t.Setenv(k, v)
			}
			if _, err := LoadConfig(""); err == nil {
				t.Fatalf("expected validation error for %s", tc.name)
			}
		})
	}
}
