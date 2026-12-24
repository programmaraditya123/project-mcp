import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Welcome | Project-MCP",
  description: "Project-MCP minimal welcome page.",
};

const SERVICE_ENDPOINTS = [
  {
    name: "Fastify Backend Health",
    path: "/api/v1/health",
    description: "Gateway liveness endpoint hosted on Zoho Catalyst.",
  },
  {
    name: "FastAPI Microservice Health",
    path: "/health",
    description: "Python microservice liveness endpoint hosted on Zoho Catalyst.",
  },
] as const;

/** Minimal unstyled welcome page for Project-MCP. */
export default function HomePage() {
  return (
    <main>
      <header>
        <h1>Welcome to Project-MCP</h1>
        <p>The frontend is live with a minimal unstyled welcome page.</p>
      </header>
      <section>
        <h2>Service Health Endpoints</h2>
        <ul>
          {SERVICE_ENDPOINTS.map((endpoint) => (
            <li key={endpoint.path}>
              <strong>{endpoint.name}</strong>: <code>{endpoint.path}</code> —{" "}
              {endpoint.description}
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}
