import { describe, it, expect, vi, afterAll, beforeEach } from "vitest";

// Mock dependencies
const mockRender = vi.fn();

vi.mock("react-dom/client", () => ({
  createRoot: () => ({
    render: mockRender,
  }),
}));

vi.mock("@trimble-oss/moduswebcomponents/loader", () => ({
  defineCustomElements: vi.fn(),
}));

vi.mock("@trimble-oss/moduswebcomponents", () => ({}));

vi.mock("react-router-dom", () => ({
  RouterProvider: vi
    .fn()
    .mockImplementation(({ router }) => <div data-testid="router-provider" data-router={router} />),
}));

vi.mock("../../routers/router.jsx", () => ({
  default: { routes: [] },
}));

vi.mock("../../providers/NotificationProvider", () => ({
  NotificationProvider: vi.fn().mockImplementation(({ children }) => <div>{children}</div>),
}));

vi.mock("../../components/common/ErrorBoundary/ErrorBoundary", () => ({
  default: vi.fn().mockImplementation(({ children }) => <div>{children}</div>),
}));

// Create a mock document.getElementById
const originalGetElementById = document.getElementById;
const mockGetElementById = vi.fn().mockReturnValue(document.createElement("div"));
document.getElementById = mockGetElementById;

describe("main", () => {
  beforeEach(() => {
    vi.resetModules();
  });

  it("calls defineCustomElements", async () => {
    // Import the main module which executes the code
    await import("./main.jsx");

    // Verify defineCustomElements was called
    const { defineCustomElements } = await import("@trimble-oss/moduswebcomponents/loader");
    expect(defineCustomElements).toHaveBeenCalled();
  }, 20000);

  it("renders the app with RouterProvider", async () => {
    // Import the main module which executes the code
    await import("./main.jsx");

    // Verify getElementById was called with 'root'
    expect(mockGetElementById).toHaveBeenCalledWith("root");

    // Verify render was called
    expect(mockRender).toHaveBeenCalled();
  }, 20000);

  // Clean up mocks
  afterAll(() => {
    document.getElementById = originalGetElementById;
  });
});
