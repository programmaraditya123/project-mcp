# Known Issues — `go-microservice`

1. **Cassandra Startup / Connection Timing:** Apache Cassandra nodes may take several seconds to accept CQL connections; `cassandra.go` should retry connection initialization with exponential backoff on startup.
2. **Replication Factor:** Local dev uses `SimpleStrategy` with `replication_factor: 1`, whereas production Cassandra/Astra clusters require `NetworkTopologyStrategy`. Make strategy/RF configurable via env vars.
