// @vitest-environment jsdom
import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import HomePage from "../app/page";

afterEach(() => {
  cleanup();
});

describe("HomePage", () => {
  it("renders the welcome heading and description", () => {
    render(<HomePage />);

    const heading = screen.getByRole("heading", {
      level: 1,
      name: /welcome to project-mcp/i,
    });
    expect(heading).toBeTruthy();
    expect(
      screen.getByText(/minimal unstyled welcome page/i),
    ).toBeTruthy();
  });

  it("lists both Fastify and FastAPI health endpoints", () => {
    render(<HomePage />);

    expect(screen.getByText("/api/v1/health")).toBeTruthy();
    expect(screen.getByText("/health")).toBeTruthy();
  });

  it("renders without inline styles or CSS class names", () => {
    const { container } = render(<HomePage />);
    const styledElements = container.querySelectorAll("[style], [class]");
    expect(styledElements.length).toBe(0);
  });
});
