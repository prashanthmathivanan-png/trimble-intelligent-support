import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen } from "@testing-library/react";
import ErrorFallback from "./ErrorFallback";

const mockUseRouteError = vi.fn();
const mockNavigate = vi.fn();

vi.mock("react-router-dom", async () => {
  const actual = await vi.importActual("react-router-dom");
  return {
    ...actual,
    useRouteError: () => mockUseRouteError(),
    useNavigate: () => mockNavigate,
  };
});

vi.mock("./ErrorCommonContainer", () => ({
  default: () => (
    <div data-testid="error-common-container">Shared fallback</div>
  ),
}));

describe("ErrorFallback", () => {
  beforeEach(() => {
    vi.spyOn(console, "error").mockImplementation(() => {});
  });

  afterEach(() => {
    vi.restoreAllMocks();
    mockUseRouteError.mockReset();
    mockNavigate.mockReset();
  });

  it("renders the shared error container for route errors", () => {
    mockUseRouteError.mockReturnValue(new Error("Route failed"));

    render(<ErrorFallback />);

    expect(screen.getByTestId("error-common-container")).toBeInTheDocument();
  });

  it("logs the route error for debugging", () => {
    const routeError = new Error("Route failed");
    mockUseRouteError.mockReturnValue(routeError);

    render(<ErrorFallback />);

    expect(console.error).toHaveBeenCalledWith("Route error:", routeError);
  });
});
