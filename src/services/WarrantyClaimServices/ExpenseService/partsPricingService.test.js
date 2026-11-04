import { describe, it, expect, vi, beforeEach } from "vitest";
import PartsPricingService, {
  getPartsPricing,
  getPartsPricingBatched,
} from "./partsPricingService";
import tokenService from "../../TokenService/tokenService";
import { get } from "../../../config/prod-config";
import { API_ROUTES } from "../../../enums/apiRoutes";

// Mock dependencies
vi.mock("../../TokenService/tokenService");
vi.mock("../../../config/prod-config");

describe("PartsPricingService", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    global.fetch = vi.fn();
  });

  describe("getPartsPricing", () => {
    const mockFchPartyId = "12345";
    const mockPartNumbers = ["PART001", "PART002"];
    const mockAuthHeader = { Authorization: "Bearer mock-token" };
    const mockApiBaseUrl = "https://api.example.com";

    beforeEach(() => {
      tokenService.getAuthHeader.mockResolvedValue(mockAuthHeader);
      get.mockReturnValue(mockApiBaseUrl);
    });

    it("should successfully fetch parts pricing", async () => {
      const mockResponse = {
        data: [
          { partNumber: "PART001", unitPrice: 50.0 },
          { partNumber: "PART002", unitPrice: 75.5 },
        ],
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

      const result = await getPartsPricing(mockFchPartyId, mockPartNumbers);

      expect(result).toEqual(mockResponse);
      expect(global.fetch).toHaveBeenCalledWith(
        `${mockApiBaseUrl}/${API_ROUTES.EXPENSE_MANAGEMENT}/parts/pricing?fchPartyId=${mockFchPartyId}&partNumbers=PART001%2CPART002`,
        {
          method: "GET",
          headers: {
            "Content-Type": "application/json",
            ...mockAuthHeader,
          },
        }
      );
    });

    it("should throw error when fchPartyId is missing", async () => {
      await expect(getPartsPricing(null, mockPartNumbers)).rejects.toThrow(
        "FCH Party ID is required"
      );
    });

    it("should throw error when partNumbers is empty", async () => {
      await expect(getPartsPricing(mockFchPartyId, [])).rejects.toThrow(
        "Part numbers are required"
      );
    });

    it("should throw error when more than 50 part numbers", async () => {
      const tooManyParts = Array.from({ length: 51 }, (_, i) => `PART${i}`);
      await expect(getPartsPricing(mockFchPartyId, tooManyParts)).rejects.toThrow(
        "Maximum 50 part numbers allowed per request"
      );
    });

    it("should throw error when authentication is not available", async () => {
      tokenService.getAuthHeader.mockResolvedValue(null);

      await expect(getPartsPricing(mockFchPartyId, mockPartNumbers)).rejects.toThrow(
        "Authentication required. Please log in."
      );
    });

    it("should handle 401 Unauthorized error", async () => {
      global.fetch.mockResolvedValue({
        ok: false,
        status: 401,
      });

      await expect(getPartsPricing(mockFchPartyId, mockPartNumbers)).rejects.toThrow(
        "Unauthorized access. Your session may have expired."
      );
    });

    it("should handle 400 Bad Request error", async () => {
      global.fetch.mockResolvedValue({
        ok: false,
        status: 400,
      });

      await expect(getPartsPricing(mockFchPartyId, mockPartNumbers)).rejects.toThrow(
        "Invalid request parameters."
      );
    });

    it("should handle 500 Server Error", async () => {
      global.fetch.mockResolvedValue({
        ok: false,
        status: 500,
      });

      await expect(getPartsPricing(mockFchPartyId, mockPartNumbers)).rejects.toThrow(
        "Server error occurred while fetching parts pricing."
      );
    });
  });

  describe("getPartsPricingBatched", () => {
    const mockFchPartyId = "12345";
    const mockAuthHeader = { Authorization: "Bearer mock-token" };
    const mockApiBaseUrl = "https://api.example.com";

    beforeEach(() => {
      tokenService.getAuthHeader.mockResolvedValue(mockAuthHeader);
      get.mockReturnValue(mockApiBaseUrl);
    });

    it("should return empty array for empty part numbers", async () => {
      const result = await getPartsPricingBatched(mockFchPartyId, []);
      expect(result).toEqual([]);
    });

    it("should handle single batch (< 50 parts)", async () => {
      const partNumbers = Array.from({ length: 30 }, (_, i) => `PART${i}`);
      const mockResponse = {
        data: partNumbers.map((pn) => ({ partNumber: pn, unitPrice: 10.0 })),
      };

      global.fetch.mockResolvedValue({
        ok: true,
        status: 200,
        json: async () => mockResponse,
      });

      const result = await getPartsPricingBatched(mockFchPartyId, partNumbers);

      expect(result).toHaveLength(30);
      expect(global.fetch).toHaveBeenCalledTimes(1);
    });

    it("should handle multiple batches (> 50 parts)", async () => {
      const partNumbers = Array.from({ length: 120 }, (_, i) => `PART${i}`);

      global.fetch.mockImplementation(async (url) => {
        const urlObj = new URL(url);
        const parts = urlObj.searchParams.get("partNumbers").split(",");
        return {
          ok: true,
          status: 200,
          json: async () => ({
            data: parts.map((pn) => ({ partNumber: pn, unitPrice: 10.0 })),
          }),
        };
      });

      const result = await getPartsPricingBatched(mockFchPartyId, partNumbers);

      expect(result).toHaveLength(120);
      expect(global.fetch).toHaveBeenCalledTimes(3); // 50 + 50 + 20
    });

    it("should combine results from multiple batches", async () => {
      const partNumbers = Array.from({ length: 75 }, (_, i) => `PART${i}`);

      global.fetch.mockImplementation(async (url) => {
        const urlObj = new URL(url);
        const parts = urlObj.searchParams.get("partNumbers").split(",");
        return {
          ok: true,
          status: 200,
          json: async () => ({
            data: parts.map((pn, idx) => ({
              partNumber: pn,
              unitPrice: idx * 5,
            })),
          }),
        };
      });

      const result = await getPartsPricingBatched(mockFchPartyId, partNumbers);

      expect(result).toHaveLength(75);
      expect(result[0].partNumber).toBe("PART0");
      expect(result[74].partNumber).toBe("PART74");
    });

    it("should handle errors in batched requests", async () => {
      const partNumbers = Array.from({ length: 60 }, (_, i) => `PART${i}`);

      global.fetch.mockRejectedValue(new Error("Network error"));

      await expect(getPartsPricingBatched(mockFchPartyId, partNumbers)).rejects.toThrow(
        "Network error"
      );
    });
  });

  describe("PartsPricingService default export", () => {
    it("should export getPartsPricing method", () => {
      expect(PartsPricingService.getPartsPricing).toBeDefined();
      expect(typeof PartsPricingService.getPartsPricing).toBe("function");
    });

    it("should export getPartsPricingBatched method", () => {
      expect(PartsPricingService.getPartsPricingBatched).toBeDefined();
      expect(typeof PartsPricingService.getPartsPricingBatched).toBe("function");
    });
  });
});
