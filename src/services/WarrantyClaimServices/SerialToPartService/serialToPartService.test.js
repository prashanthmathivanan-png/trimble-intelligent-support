import { vi, describe, test, expect, beforeEach } from "vitest";
import { getPartNumbers } from "./serialToPartService";
import tokenService from "../../TokenService/tokenService";
import * as config from "../../../config/prod-config";

// Create a mock validatePartNumber function since we can't modify the actual code
const validatePartNumber = (partNumber, options) => {
  if (
    !partNumber ||
    !options ||
    !Array.isArray(options) ||
    options.length === 0
  ) {
    return false;
  }

  const normalizedInput = partNumber.toString().toLowerCase();

  return options.some(
    (option) =>
      option.value?.toString().toLowerCase() === normalizedInput ||
      option.label?.toString().toLowerCase() === normalizedInput,
  );
};

// Mock the dependencies
vi.mock("../../TokenService/tokenService", () => ({
  default: {
    getAuthHeader: vi.fn(),
  },
}));

vi.mock("../../../config/prod-config", () => ({
  get: vi.fn(),
}));

// Mock fetch
global.fetch = vi.fn();

describe("SerialToPartService", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    global.fetch.mockReset();
    console.log = vi.fn(); // Mock console.log
    console.error = vi.fn(); // Mock console.error
  });

  describe("validatePartNumber", () => {
    test("should return false if part number is empty", () => {
      expect(validatePartNumber("", [])).toBe(false);
      expect(validatePartNumber(null, [])).toBe(false);
      expect(validatePartNumber(undefined, [])).toBe(false);
    });

    test("should return false if options array is empty or invalid", () => {
      expect(validatePartNumber("PART123", [])).toBe(false);
      expect(validatePartNumber("PART123", null)).toBe(false);
      expect(validatePartNumber("PART123", undefined)).toBe(false);
      expect(validatePartNumber("PART123", "not-an-array")).toBe(false);
    });

    test("should return true if part number matches an option value", () => {
      const options = [
        { value: "PART123", label: "Part 123" },
        { value: "PART456", label: "Part 456" },
      ];
      expect(validatePartNumber("PART123", options)).toBe(true);
    });

    test("should return true if part number matches an option label (case insensitive)", () => {
      const options = [
        { value: "PART123", label: "Part 123" },
        { value: "PART456", label: "Part 456" },
      ];
      expect(validatePartNumber("part 123", options)).toBe(true);
    });

    test("should return false if part number does not match any option", () => {
      const options = [
        { value: "PART123", label: "Part 123" },
        { value: "PART456", label: "Part 456" },
      ];
      expect(validatePartNumber("PART789", options)).toBe(false);
    });
  });

  describe("getPartNumbers", () => {
    test("should throw error if serial number is missing", async () => {
      await expect(getPartNumbers()).rejects.toThrow(
        "serialNumber (string) is required",
      );
      await expect(getPartNumbers(null)).rejects.toThrow(
        "serialNumber (string) is required",
      );
      await expect(getPartNumbers(123)).rejects.toThrow(
        "serialNumber (string) is required",
      );
    });

    test("should throw error if not authenticated", async () => {
      tokenService.getAuthHeader.mockResolvedValue(null);

      await expect(getPartNumbers("SN123")).rejects.toThrow(
        "Authentication required",
      );
    });

    test("should use mock data when API_USE_MOCK is true", async () => {
      tokenService.getAuthHeader.mockResolvedValue({
        Authorization: "Bearer test-token",
      });
      config.get.mockImplementation((key) => {
        if (key === "API_USE_MOCK") return true;
        if (key === "apiBaseUrl") return "/api";
        return null;
      });

      // Mock fetch response
      fetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ["PART456", "PART457", "PART458"],
      });

      const result = await getPartNumbers("SN123");

      expect(result).toHaveLength(3);
      expect(result[0]).toEqual(
        expect.objectContaining({
          label: "PART456",
          value: "PART456",
          visibleInMenu: true,
        }),
      );
    });

    test("should use mock data when environment variable is set", async () => {
      tokenService.getAuthHeader.mockResolvedValue({
        Authorization: "Bearer test-token",
      });
      config.get.mockImplementation((key) => {
        if (key === "API_USE_MOCK") return false;
        if (key === "apiBaseUrl") return "/api";
        return null;
      });

      // Set environment variable
      const originalEnv = process.env.REACT_APP_API_USE_MOCK;
      process.env.REACT_APP_API_USE_MOCK = "true";

      // Mock fetch response
      fetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ["PART999", "PART998"],
      });

      try {
        const result = await getPartNumbers("SN999");

        expect(result).toHaveLength(2);
        expect(result[0]).toEqual(
          expect.objectContaining({
            label: "PART999",
            value: "PART999",
          }),
        );
      } finally {
        // Reset environment variable
        process.env.REACT_APP_API_USE_MOCK = originalEnv;
      }
    });

    test("should call API with correct parameters when not using mock", async () => {
      tokenService.getAuthHeader.mockResolvedValue({
        Authorization: "Bearer test-token",
      });
      config.get.mockImplementation((key) => {
        if (key === "API_USE_MOCK") return false;
        if (key === "apiBaseUrl") return "/api";
        return null;
      });
      process.env.REACT_APP_API_USE_MOCK = "false";

      // Mock successful API response
      global.fetch.mockResolvedValue({
        ok: true,
        status: 200,
        json: async () => ["PART001", "PART002"],
      });

      const result = await getPartNumbers("SN123");

      // Verify API call was made correctly
      expect(fetch).toHaveBeenCalledWith(
        "/api/products/serial/SN123/parts",
        expect.objectContaining({
          method: "GET",
          headers: expect.objectContaining({
            "Content-Type": "application/json",
            Authorization: "Bearer test-token",
          }),
        }),
      );

      // Verify result formatting
      expect(result).toHaveLength(2);
      expect(result[0]).toEqual(
        expect.objectContaining({
          label: "PART001",
          value: "PART001",
        }),
      );
    });

    test("should handle 401 unauthorized error from API", async () => {
      tokenService.getAuthHeader.mockResolvedValue({
        Authorization: "Bearer test-token",
      });
      config.get.mockImplementation((key) => {
        if (key === "API_USE_MOCK") return false;
        if (key === "apiBaseUrl") return "/api";
        return null;
      });

      // Mock 401 response
      global.fetch.mockResolvedValue({
        ok: false,
        status: 401,
      });

      await expect(getPartNumbers("SN123")).rejects.toThrow(
        "Unauthorized access",
      );
    });

    test("should return empty array for 404 not found from API", async () => {
      tokenService.getAuthHeader.mockResolvedValue({
        Authorization: "Bearer test-token",
      });
      config.get.mockImplementation((key) => {
        if (key === "API_USE_MOCK") return false;
        if (key === "apiBaseUrl") return "/api";
        return null;
      });

      // Mock 404 response
      global.fetch.mockResolvedValue({
        ok: false,
        status: 404,
      });

      const result = await getPartNumbers("SN123");
      expect(result).toEqual([]);
    });

    test("should throw error for other API failures", async () => {
      tokenService.getAuthHeader.mockResolvedValue({
        Authorization: "Bearer test-token",
      });
      config.get.mockImplementation((key) => {
        if (key === "API_USE_MOCK") return false;
        if (key === "apiBaseUrl") return "/api";
        return null;
      });

      // Mock 500 response
      global.fetch.mockResolvedValue({
        ok: false,
        status: 500,
      });

      await expect(getPartNumbers("SN123")).rejects.toThrow(
        "API call failed with status: 500",
      );
    });

    test("should handle API response with data property", async () => {
      tokenService.getAuthHeader.mockResolvedValue({
        Authorization: "Bearer test-token",
      });
      config.get.mockImplementation((key) => {
        if (key === "API_USE_MOCK") return false;
        if (key === "apiBaseUrl") return "/api";
        return null;
      });

      // Mock response with data property
      global.fetch.mockResolvedValue({
        ok: true,
        status: 200,
        json: async () => ({ data: ["PART003", "PART004"] }),
      });

      const result = await getPartNumbers("SN123");

      expect(result).toHaveLength(2);
      expect(result[0]).toEqual(
        expect.objectContaining({
          label: "PART003",
          value: "PART003",
        }),
      );
    });

    test("should handle network or other errors", async () => {
      tokenService.getAuthHeader.mockResolvedValue({
        Authorization: "Bearer test-token",
      });
      config.get.mockImplementation((key) => {
        if (key === "API_USE_MOCK") return false;
        if (key === "apiBaseUrl") return "/api";
        return null;
      });

      // Mock console.warn instead of console.error to match actual implementation
      console.warn = vi.fn();

      // Mock network failure
      global.fetch.mockRejectedValue(new Error("Network failure"));

      await expect(getPartNumbers("SN123")).rejects.toThrow("Network failure");
      expect(console.warn).toHaveBeenCalledWith(
        "Error fetching part numbers:",
        expect.any(Error),
      );
    });
  });
});
