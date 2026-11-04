import { beforeEach, describe, expect, it, vi } from "vitest";
import { API_ROUTES } from "../../enums/apiRoutes";
import { SupportProductsService } from "./supportProductsService";
import tokenService from "../TokenService/tokenService";
import { get } from "../../config/prod-config";

vi.mock("../TokenService/tokenService", () => ({
  default: {
    getAuthHeader: vi.fn(),
  },
}));

vi.mock("../../config/prod-config", () => ({
  get: vi.fn(),
}));

describe("SupportProductsService", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    global.fetch = vi.fn();
    get.mockReturnValue("/api");
  });

  it("fetches products for a record type", async () => {
    tokenService.getAuthHeader.mockResolvedValue({ Authorization: "Bearer token" });
    global.fetch.mockResolvedValue({
      ok: true,
      json: async () => ({
        data: {
          items: [
            {
              recordType: "rt-geo",
              productFamilyLabel: "GNSS",
              productFamilyValue: "GNSS",
              productNameLabel: "R12",
              productNameValue: "R12",
            },
          ],
        },
        meta: { requestId: "req-1" },
      }),
    });

    const result = await SupportProductsService.getSupportProducts({ recordType: "rt-geo" });

    expect(global.fetch).toHaveBeenCalledWith(
      `/api/${API_ROUTES.PRODUCT_MANAGEMENT}/support-geospatial-products?recordType=rt-geo`,
      expect.objectContaining({
        method: "GET",
        headers: expect.objectContaining({
          Authorization: "Bearer token",
        }),
      })
    );
    expect(result.items).toHaveLength(1);
    expect(result.meta).toEqual({ requestId: "req-1" });
  });

  it("includes api-version when provided", async () => {
    tokenService.getAuthHeader.mockResolvedValue({ Authorization: "Bearer token" });
    global.fetch.mockResolvedValue({
      ok: true,
      json: async () => ({ data: { items: [] }, meta: null }),
    });

    await SupportProductsService.getSupportProducts({ recordType: "rt-geo", apiVersion: "v1" });

    expect(global.fetch).toHaveBeenCalledWith(
      expect.stringContaining("api-version=v1"),
      expect.any(Object)
    );
  });

  it("throws when recordType is missing", async () => {
    await expect(SupportProductsService.getSupportProducts({})).rejects.toThrow(
      "recordType is required"
    );
  });

  it("throws when not authenticated", async () => {
    tokenService.getAuthHeader.mockResolvedValue(null);
    await expect(
      SupportProductsService.getSupportProducts({ recordType: "rt-geo" })
    ).rejects.toThrow("Authentication required");
  });

  it("handles 400 errors as structured payload", async () => {
    tokenService.getAuthHeader.mockResolvedValue({ Authorization: "Bearer token" });
    global.fetch.mockResolvedValue({
      ok: false,
      status: 400,
      json: async () => ({
        error: { message: "Invalid recordType", code: "BAD_RECORD_TYPE", details: [] },
      }),
    });

    await expect(
      SupportProductsService.getSupportProducts({ recordType: "bad" })
    ).rejects.toMatchObject({
      status: 400,
      code: "BAD_RECORD_TYPE",
    });
  });
});
