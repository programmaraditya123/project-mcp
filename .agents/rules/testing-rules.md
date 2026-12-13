# Monorepo Testing Rules

## Required Test Runners by Service
- `fastify-backend`: `vitest` (`npm test`)
- `frontend`: `vitest` (`npm test`)
- `microservices/fastapi-microservice`: `pytest` (`pytest`)
- `microservices/go-microservice`: `go test` (`go test ./...`)

## Verification Standards
1. Every new service module, repository, Bloom filter helper, LLM adapter, or Go log handler must include unit tests.
2. Test files (`.test.ts`, `_test.py`, `_test.go`) must also follow the **40–80 lines** file-size rule; split suites by feature/scenario when needed.
3. Mock external network boundaries (Neon, RedisBloom, Cassandra, Krutrim API) in unit tests; verify real contracts in integration tests.
4. Never claim a task is complete unless tests pass and all changed `.js`/`.ts`/`.py`/`.go` files pass line-count verification (40–80 lines).
