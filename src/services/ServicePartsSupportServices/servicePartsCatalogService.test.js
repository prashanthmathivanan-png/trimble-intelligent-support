import { beforeEach, describe, expect, it, vi } from "vitest";
import { API_ROUTES } from "../../enums/apiRoutes";
import ServicePartsCatalogService from "./servicePartsCatalogService";

vi.mock("../TokenService/tokenService", () => ({
  default: {
    getAuthHeader: vi.fn(async () => ({ Authorization: "Bearer test-token" })),
  },
}));

vi.mock("../../config/prod-config", () => ({
  get: vi.fn((key) => (key === "apiBaseUrl" ? "/api" : undefined)),
}));

describe("ServicePartsCatalogService", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    global.fetch = vi.fn();
  });

  it("searches the SPS catalog with contract query params only", async () => {
    global.fetch.mockResolvedValue({
      ok: true,
      json: async () => ({
        serviceParts: [{ servicePartNumber: "SP-10001" }],
        pagination: { limit: 25, currentPage: 2, totalCount: 50 },
      }),
    });

    const result = await ServicePartsCatalogService.searchCatalogParts({
      filter: "EW",
      page: 2,
      limit: 25,
    });

    expect(result.serviceParts).toHaveLength(1);
    expect(global.fetch).toHaveBeenCalledTimes(1);

    const [url, options] = global.fetch.mock.calls[0];
    expect(url).toContain(`/api/${API_ROUTES.PRODUCT_MANAGEMENT}/service-parts?`);
    expect(url).toContain("workflowType=Service+Part+Support");
    expect(url).toContain("filter=EW");
    expect(url).toContain("page=2");
    expect(url).toContain("limit=25");
    expect(url).not.toContain("partNumber");
    expect(url).not.toContain("productModelName");
    expect(url).not.toContain("globalBusinessArea");
    expect(options.method).toBe("GET");
    expect(options.headers.Authorization).toBe("Bearer test-token");
  });

  it("always sends workflowType and clamps limit to 1..100", async () => {
    global.fetch.mockResolvedValue({
      ok: true,
      json: async () => ({ serviceParts: [], pagination: {} }),
    });

    await ServicePartsCatalogService.searchCatalogParts({ limit: 500 });

    const [url] = global.fetch.mock.calls[0];
    expect(url).toContain("workflowType=Service+Part+Support");
    expect(url).toContain("limit=100");
    expect(url).not.toContain("filter=");
  });

  it("sends cursor and direction when provided", async () => {
    global.fetch.mockResolvedValue({
      ok: true,
      json: async () => ({ serviceParts: [], pagination: {} }),
    });

    await ServicePartsCatalogService.searchCatalogParts({
      cursor: "U1AtMTAwMDE=",
      direction: "prev",
    });

    const [url] = global.fetch.mock.calls[0];
    expect(url).toContain("cursor=U1AtMTAwMDE%3D");
    expect(url).toContain("direction=prev");
    expect(url).toContain("workflowType=Service+Part+Support");
  });

  it("throws when authentication is missing", async () => {
    const tokenService = (await import("../TokenService/tokenService")).default;
    tokenService.getAuthHeader.mockResolvedValueOnce(null);

    await expect(ServicePartsCatalogService.searchCatalogParts({})).rejects.toThrow(
      "Authentication required"
    );
    expect(global.fetch).not.toHaveBeenCalled();
  });
});
