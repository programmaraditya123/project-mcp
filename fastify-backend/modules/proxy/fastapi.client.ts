export interface FastApiProxyOptions {
  baseUrl?: string;
  internalSecret?: string;
  timeoutMs?: number;
}

export interface FastApiRequestInput {
  method: "GET" | "POST";
  path: string;
  requestId: string;
  body?: unknown;
  query?: Record<string, string | number | undefined>;
}

export interface FastApiResponse<T = unknown> {
  status: number;
  data: T;
}

const DEFAULT_FASTAPI_URL = "http://127.0.0.1:8000";
const DEFAULT_TIMEOUT_MS = 20_000;

export function createFastApiClient(options: FastApiProxyOptions = {}) {
  const baseUrl = (options.baseUrl ?? process.env.FASTAPI_URL ?? DEFAULT_FASTAPI_URL).replace(/\/+$/, "");
  const secret = options.internalSecret ?? process.env.INTERNAL_SERVICE_SECRET ?? "";
  const timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;

  return {
    async request<T = unknown>(input: FastApiRequestInput): Promise<FastApiResponse<T>> {
      const url = new URL(`${baseUrl}${input.path}`);
      if (input.query) {
        for (const [key, value] of Object.entries(input.query)) {
          if (value !== undefined) url.searchParams.set(key, String(value));
        }
      }

      const headers: Record<string, string> = {
        "x-request-id": input.requestId,
        "x-internal-secret": secret,
      };
      if (input.body !== undefined) headers["Content-Type"] = "application/json";

      const response = await fetch(url.toString(), {
        method: input.method,
        headers,
        body: input.body !== undefined ? JSON.stringify(input.body) : undefined,
        signal: AbortSignal.timeout(timeoutMs),
      });

      const data = (await response.json().catch(() => ({}))) as T;
      return { status: response.status, data };
    },
  };
}
