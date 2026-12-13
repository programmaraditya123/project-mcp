# Known Issues — `fastapi-microservice`

1. **Krutrim OpenAI-Compatible vs Native Schema Differences:** Verify exact Krutrim tool-calling and SSE chunk formats inside `app/llm/normalizer.py` so `KrutrimAdapter` maps cleanly to `NormalizedStreamChunk`.
2. **Long SSE Streams on Serverless/Proxy:** Configure explicit `httpx` read timeouts and Zoho Catalyst AppSail (always-on container mode) rather than short-timeout FaaS functions for SSE streaming.
