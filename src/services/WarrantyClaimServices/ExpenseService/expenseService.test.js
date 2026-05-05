import { describe, it, expect, vi, beforeEach } from "vitest";
import ExpenseService, { getAccountRates } from "./expenseService";
import tokenService from "../../TokenService/tokenService";
import { get } from "../../../config/prod-config";

// Mock dependencies
vi.mock("../../TokenService/tokenService");
vi.mock("../../../config/prod-config");

describe("ExpenseService", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    global.fetch = vi.fn();
  });

  describe("getAccountRates", () => {
    const mockFchPartyId = "12345";
    const mockBusinessArea = "Construction";
    const mockAuthHeader = { Authorization: "Bearer mock-token" };
    const mockApiBaseUrl = "https://api.example.com";

    beforeEach(() => {
      tokenService.getAuthHeader.mockResolvedValue(mockAuthHeader);
      get.mockReturnValue(mockApiBaseUrl);
    });

    it("should successfully fetch account rates", async () => {
      const mockResponse = {
        data: {
          rates: [
            { type: "labour", rate: 50 },
            { type: "parts", rate: 100 },
          ],
        },
        meta: {
          version: "1.0",
          timestamp: "2024-01-01T00:00:00Z",
        },
      };

      global.fetch.mockResolvedValue({
        ok: true,
        status: 200,
        json: async () => mockResponse,
      });

      const result = await getAccountRates(mockFchPartyId, mockBusinessArea);

      expect(result).toEqual(mockResponse);
      expect(global.fetch).toHaveBeenCalledWith(
        `${mockApiBaseUrl}/expense/account/rates?fchPartyId=${mockFchPartyId}&businessArea=${mockBusinessArea}`,
        {
          method: "GET",
          headers: {
            "Content-Type": "application/json",
            ...mockAuthHeader,
          },
        },
      );
    });

    it("should throw error when fchPartyId is missing", async () => {
      await expect(getAccountRates(null, mockBusinessArea)).rejects.toThrow(
        "FCH Party ID is required",
      );
    });

    it("should throw error when businessArea is missing", async () => {
      await expect(getAccountRates(mockFchPartyId, null)).rejects.toThrow(
        "Business Area is required",
      );
    });

    it("should throw error when authentication is not available", async () => {
      tokenService.getAuthHeader.mockResolvedValue(null);

      await expect(
        getAccountRates(mockFchPartyId, mockBusinessArea),
      ).rejects.toThrow("Authentication required. Please log in.");
    });

    it("should handle 401 Unauthorized error", async () => {
      global.fetch.mockResolvedValue({
        ok: false,
        status: 401,
      });

      await expect(
        getAccountRates(mockFchPartyId, mockBusinessArea),
      ).rejects.toThrow("Unauthorized access. Your session may have expired.");
    });

    it("should handle 404 Not Found error", async () => {
      global.fetch.mockResolvedValue({
        ok: false,
        status: 404,
      });

      await expect(
        getAccountRates(mockFchPartyId, mockBusinessArea),
      ).rejects.toThrow("Account rates not found for the provided parameters.");
    });

    it("should handle 400 Bad Request error", async () => {
      global.fetch.mockResolvedValue({
        ok: false,
        status: 400,
      });

      await expect(
        getAccountRates(mockFchPartyId, mockBusinessArea),
      ).rejects.toThrow("Invalid request parameters.");
    });

    it("should handle 500 Server Error", async () => {
      global.fetch.mockResolvedValue({
        ok: false,
        status: 500,
      });

      await expect(
        getAccountRates(mockFchPartyId, mockBusinessArea),
      ).rejects.toThrow("Server error occurred while fetching account rates.");
    });

    it("should handle generic error for other status codes", async () => {
      global.fetch.mockResolvedValue({
        ok: false,
        status: 503,
      });

      await expect(
        getAccountRates(mockFchPartyId, mockBusinessArea),
      ).rejects.toThrow("API call failed with status: 503");
    });

    it("should warn when response does not contain expected data structure", async () => {
      const consoleWarnSpy = vi.spyOn(console, "warn").mockImplementation();
      const mockResponse = {
        meta: {
          version: "1.0",
        },
      };

      global.fetch.mockResolvedValue({
        ok: true,
        status: 200,
        json: async () => mockResponse,
      });

      await getAccountRates(mockFchPartyId, mockBusinessArea);

      expect(consoleWarnSpy).toHaveBeenCalledWith(
        "API response does not contain expected data structure",
      );

      consoleWarnSpy.mockRestore();
    });
  });

  describe("ExpenseService default export", () => {
    it("should export getAccountRates method", () => {
      expect(ExpenseService.getAccountRates).toBeDefined();
      expect(typeof ExpenseService.getAccountRates).toBe("function");
    });
  });
});
