import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { FastifyInstance } from "fastify";
import { buildApp } from "../app.js";

describe("fastify-backend health endpoints", () => {
  let app: FastifyInstance;

  beforeAll(async () => {
    app = await buildApp({ environment: "test", enableLogger: false });
  }, 15_000);

  afterAll(async () => {
    await app.close();
  });

  it.each(["/", "/health", "/api/v1/health"])(
    "returns ok health payload for %s",
    async (url) => {
      const response = await app.inject({
        method: "GET",
        url,
        headers: { "x-request-id": "req-fastify-123" },
      });

      expect(response.statusCode).toBe(200);
      expect(response.headers["x-request-id"]).toBe("req-fastify-123");
      expect(response.json()).toEqual({
        status: "ok",
        service: "fastify-backend",
        environment: "test",
        message: "your fastify backend is live",
        requestId: "req-fastify-123",
      });
    },
  );

  it("generates a correlation id when x-request-id is absent", async () => {
    const response = await app.inject({ method: "GET", url: "/health" });

    expect(response.statusCode).toBe(200);
    const body = response.json() as { requestId: string };
    expect(typeof body.requestId).toBe("string");
    expect(body.requestId.length).toBeGreaterThan(0);
    expect(response.headers["x-request-id"]).toBe(body.requestId);
  });

  it("returns 401 for unauthenticated /api/v1/auth/me and 404 for unknown routes", async () => {
    const meResponse = await app.inject({ method: "GET", url: "/api/v1/auth/me" });
    expect(meResponse.statusCode).toBe(401);
    const missingResponse = await app.inject({ method: "GET", url: "/api/v1/unknown" });
    expect(missingResponse.statusCode).toBe(404);
  });
});
