package main

import (
	"errors"
	"fmt"
	"net"
	"strconv"
	"time"
)

const devPlaceholderSecret = "dev-internal-secret-change-in-production"

type CassandraConfig struct {
	Hosts    []string
	Port     int
	Keyspace string
	Username string
	Password string
}

type AstraConfig struct {
	Endpoint string
	Token    string
	Keyspace string
}

type Config struct {
	ServiceName     string
	Environment     string
	Host            string
	Port            int
	LogLevel        string
	ReadTimeout     time.Duration
	WriteTimeout    time.Duration
	IdleTimeout     time.Duration
	ShutdownTimeout time.Duration
	InternalSecret  string
	Cassandra       CassandraConfig
	Astra           AstraConfig
	RedisURL        string
}

func resolvePortFromEnv(primaryKey, fallbackKey string) (int, error) {
	raw := envString(primaryKey, "")
	if raw == "" {
		raw = envString(fallbackKey, "")
	}
	if raw == "" {
		return defaultPort, nil
	}
	port, err := strconv.Atoi(raw)
	if err != nil || port < minPort || port > maxPort {
		return 0, fmt.Errorf("listening port must be an integer between %d and %d", minPort, maxPort)
	}
	return port, nil
}

func (c Config) Validate() error {
	if c.Environment == "production" {
		if len(c.InternalSecret) < 16 || c.InternalSecret == devPlaceholderSecret {
			return errors.New("production requires a strong INTERNAL_SERVICE_SECRET")
		}
	}
	if (c.Cassandra.Username == "") != (c.Cassandra.Password == "") {
		return errors.New("CASSANDRA_USERNAME and CASSANDRA_PASSWORD must both be set")
	}
	if (c.Astra.Endpoint == "") != (c.Astra.Token == "") {
		return errors.New("ASTRA_DB_API_ENDPOINT and ASTRA_DB_APPLICATION_TOKEN must both be set")
	}
	return nil
}

func (c Config) Addr() string              { return net.JoinHostPort(c.Host, strconv.Itoa(c.Port)) }
func (c Config) CassandraConfigured() bool { return len(c.Cassandra.Hosts) > 0 }
func (c Config) AstraConfigured() bool     { return c.Astra.Endpoint != "" && c.Astra.Token != "" }
