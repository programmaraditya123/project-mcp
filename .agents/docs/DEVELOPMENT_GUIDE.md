# Monorepo Development Guide

## Prerequisites
- Node.js 20+ (`fastify-backend`, `frontend`)
- Python 3.12+ with `pip` & `venv` (`microservices/fastapi-microservice`)
- Go 1.23+ (`microservices/go-microservice`)
- Redis Stack (with RedisBloom on `:6379`, native local or Redis Cloud) and Apache Cassandra (`:9042`, native local or managed/Astra DB)
- Neon PostgreSQL connection string (`DATABASE_URL`) and Krutrim API key (`KRUTRIM_API_KEY`)
- **No Docker:** Run all services and databases natively or via managed cloud endpoints (never create `Dockerfile` or `docker-compose.yml`).

## Local Startup Order
1. Ensure **Redis Stack (RedisBloom)** (`:6379`) and **Apache Cassandra** (`:9042`) are reachable (native local services or managed cloud endpoints).
2. Start **`go-microservice`** on `:8080` (`go run main.go`) — initializes Cassandra keyspace/tables.
3. Start **`fastapi-microservice`** on `:8000` (`uvicorn main:app --port 8000 --reload`).
4. Start **`fastify-backend`** on `:4000` (warms RedisBloom from Neon, connects to `:8000` and `:8080`).
5. Start **`frontend`** on `:3000` (`npm run dev`, points `NEXT_PUBLIC_API_URL` to `http://localhost:4000`).

## Pre-Commit Checklist
- Verify every modified `.js`, `.ts`, `.py`, and `.go` file is **40–80 lines**.
- Run `vitest`, `pytest`, and `go test ./...` for touched services.
