package main

import (
	"strings"
	"time"
)

type timeoutConfig struct {
	read     time.Duration
	write    time.Duration
	idle     time.Duration
	shutdown time.Duration
}

func loadTimeouts() (timeoutConfig, error) {
	read, err := envDurationSeconds("READ_TIMEOUT_SECONDS", 10)
	if err != nil {
		return timeoutConfig{}, err
	}
	write, err := envDurationSeconds("WRITE_TIMEOUT_SECONDS", 15)
	if err != nil {
		return timeoutConfig{}, err
	}
	idle, err := envDurationSeconds("IDLE_TIMEOUT_SECONDS", 60)
	if err != nil {
		return timeoutConfig{}, err
	}
	shutdown, err := envDurationSeconds("SHUTDOWN_TIMEOUT_SECONDS", 10)
	if err != nil {
		return timeoutConfig{}, err
	}
	return timeoutConfig{read: read, write: write, idle: idle, shutdown: shutdown}, nil
}

// LoadConfig loads an optional .env file and builds a validated server Config.
func LoadConfig(envFile string) (Config, error) {
	if err := loadDotEnvIfExists(envFile); err != nil {
		return Config{}, err
	}
	port, err := resolvePort()
	if err != nil {
		return Config{}, err
	}
	timeouts, err := loadTimeouts()
	if err != nil {
		return Config{}, err
	}
	cassPort, err := envInt("CASSANDRA_PORT", 9042, minPort, maxPort)
	if err != nil {
		return Config{}, err
	}
	cfg := Config{
		ServiceName:     envString("SERVICE_NAME", "go-microservice"),
		Environment:     envString("ENVIRONMENT", "development"),
		Host:            envString("HOST", "0.0.0.0"),
		Port:            port,
		LogLevel:        strings.ToLower(envString("LOG_LEVEL", "info")),
		ReadTimeout:     timeouts.read,
		WriteTimeout:    timeouts.write,
		IdleTimeout:     timeouts.idle,
		ShutdownTimeout: timeouts.shutdown,
		InternalSecret:  envString("INTERNAL_SERVICE_SECRET", ""),
		Cassandra: CassandraConfig{
			Hosts:    envCSV("CASSANDRA_HOSTS"),
			Port:     cassPort,
			Keyspace: envString("CASSANDRA_KEYSPACE", "project_mcp_logs"),
			Username: envString("CASSANDRA_USERNAME", ""),
			Password: envString("CASSANDRA_PASSWORD", ""),
		},
		Astra: AstraConfig{
			Endpoint: envString("ASTRA_DB_API_ENDPOINT", ""),
			Token:    envString("ASTRA_DB_APPLICATION_TOKEN", ""),
			Keyspace: envString("ASTRA_DB_KEYSPACE", "project_mcp_logs"),
		},
		RedisURL: envString("REDIS_URL", ""),
	}
	return cfg, cfg.Validate()
}
