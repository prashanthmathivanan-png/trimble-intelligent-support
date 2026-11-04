import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { BannersService } from "./bannersService";
import tokenService from "../TokenService/tokenService";
import { get } from "../../config/prod-config";
import { API_ROUTES } from "../../enums/apiRoutes";

vi.mock("../TokenService/tokenService");
vi.mock("../../config/prod-config");

describe("BannersService", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    global.fetch = vi.fn();
    get.mockReturnValue("http://api.test");
    tokenService.getAuthHeader.mockResolvedValue({
      Authorization: "Bearer test-token",
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe("fetchBanners", () => {
    it("fetches banners successfully and returns the data array", async () => {
      const mockData = [
        { id: "banner-1", type: "info", message: "Scheduled maintenance" },
        { id: "banner-2", type: "warning", message: "Service degraded" },
      ];

      global.fetch.mockResolvedValue({
        ok: true,
        json: async () => ({ data: mockData }),
      });

      const result = await BannersService.fetchBanners("acc-123");

      expect(result).toEqual(mockData);
      expect(global.fetch).toHaveBeenCalledWith(
        expect.stringContaining(`/${API_ROUTES.ACCOUNT_MANAGEMENT}/banners?accountId=acc-123`),
        expect.objectContaining({
          headers: expect.objectContaining({
            "Content-Type": "application/json",
            Authorization: "Bearer test-token",
          }),
        })
      );
    });

    it("builds the URL from the configured apiBaseUrl", async () => {
      global.fetch.mockResolvedValue({
        ok: true,
        json: async () => ({ data: [] }),
      });

      await BannersService.fetchBanners("acc-456");

      const calledUrl = global.fetch.mock.calls[0][0];
      expect(calledUrl).toBe(
        `http://api.test/${API_ROUTES.ACCOUNT_MANAGEMENT}/banners?accountId=acc-456`
      );
    });

    it("throws when not authenticated", async () => {
      tokenService.getAuthHeader.mockResolvedValue(null);

      await expect(BannersService.fetchBanners("acc-123")).rejects.toThrow(
        "Authentication required. Please log in."
      );

      expect(global.fetch).not.toHaveBeenCalled();
    });

    it("throws when response data is not an array", async () => {
      global.fetch.mockResolvedValue({
        ok: true,
        json: async () => ({ data: null }),
      });

      await expect(BannersService.fetchBanners("acc-123")).rejects.toThrow(
        "Unexpected response shape: data is not an array."
      );
    });

    it("handles 401 unauthorized", async () => {
      global.fetch.mockResolvedValue({ ok: false, status: 401 });

      await expect(BannersService.fetchBanners("acc-123")).rejects.toThrow(
        "Unauthorized access. Your session may have expired."
      );
    });

    it("handles 403 forbidden", async () => {
      global.fetch.mockResolvedValue({ ok: false, status: 403 });

      await expect(BannersService.fetchBanners("acc-123")).rejects.toThrow(
        "Forbidden. You don't have permission to access this resource."
      );
    });

    it("handles 404 not found", async () => {
      global.fetch.mockResolvedValue({ ok: false, status: 404 });

      await expect(BannersService.fetchBanners("acc-123")).rejects.toThrow(
        "Banners resource not found."
      );
    });

    it("handles 400 with a custom error message from the API", async () => {
      global.fetch.mockResolvedValue({
        ok: false,
        status: 400,
        json: async () => ({ error: { message: "Invalid accountId format" } }),
      });

      await expect(BannersService.fetchBanners("acc-123")).rejects.toMatchObject({
        status: 400,
        message: "Invalid accountId format",
      });
    });

    it("handles 400 with default message when body has no error", async () => {
      global.fetch.mockResolvedValue({
        ok: false,
        status: 400,
        json: async () => ({}),
      });

      await expect(BannersService.fetchBanners("acc-123")).rejects.toMatchObject({
        status: 400,
        message: "Bad request",
      });
    });

    it("handles 500 server error", async () => {
      global.fetch.mockResolvedValue({ ok: false, status: 500 });

      await expect(BannersService.fetchBanners("acc-123")).rejects.toThrow(
        "Server error occurred while fetching banners."
      );
    });

    it("handles unexpected status codes", async () => {
      global.fetch.mockResolvedValue({ ok: false, status: 503 });

      await expect(BannersService.fetchBanners("acc-123")).rejects.toThrow(
        "Banners API call failed with status: 503"
      );
    });
  });
});
