import { getAtlasCases } from "./atlasService";
import tokenService from "../../TokenService/tokenService";
import { get } from "../../../config/prod-config";
import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";

// Mock dependencies
vi.mock("../../TokenService/tokenService", () => {
  return {
    default: {
      getAuthHeader: vi.fn(),
    },
  };
});

vi.mock("../../../config/prod-config", () => ({
  get: vi.fn(),
}));

describe("atlasService", () => {
  // Mock data
  const mockSerialNumber = "SN12345";
  const mockPartNumber = "PN67890";
  const mockDateFrom = "2023-10-22";
  const mockDateTo = "2024-10-22";
  const mockFilter = "test";
  const mockLimit = 10;
  const mockPage = 1;
  const mockAuthHeader = { Authorization: "Bearer test-token" };
  const mockBaseUrl = "https://api.example.com";
  const mockResponse = {
    data: [
      {
        caseNumber: "ATLAS-001",
        caseType: "repair",
        status: "closed",
        createdDate: "2024-05-15T10:00:00Z",
        closedDate: "2024-05-20T14:30:00Z",
        description: "Test case",
      },
    ],
    pagination: {
      total: 1,
      currentPage: 1,
      totalPages: 1,
      nextCursor: null,
      prevCursor: null,
      hasNext: false,
      hasPrev: false,
    },
    meta: {
      version: "1.0",
      timestamp: "2024-10-22T12:00:00Z",
      requestId: "req123",
      correlationId: "corr123",
      processingTime: "120ms",
    },
  };

  beforeEach(() => {
    vi.clearAllMocks();
    tokenService.getAuthHeader.mockResolvedValue(mockAuthHeader);
    get.mockReturnValue(mockBaseUrl);
    global.fetch = vi.fn();
  });

  afterEach(() => {
    delete global.fetch;
  });

  it("should fetch Atlas cases successfully", async () => {
    // Mock fetch response
    global.fetch.mockResolvedValueOnce({
      ok: true,
      json: vi.fn().mockResolvedValueOnce(mockResponse),
    });

    const result = await getAtlasCases(
      mockSerialNumber,
      mockPartNumber,
      mockDateFrom,
      mockDateTo,
      mockFilter,
      mockLimit,
      mockPage,
    );

    // Verify API call
    expect(tokenService.getAuthHeader).toHaveBeenCalled();
    expect(get).toHaveBeenCalledWith("apiBaseUrl");

    // Verify URL construction
    const expectedUrl = `${mockBaseUrl}/products/atlas-cases?serialNumber=${mockSerialNumber}&partNumber=${mockPartNumber}&dateFrom=${mockDateFrom}&dateTo=${mockDateTo}&filter=${mockFilter}&limit=${mockLimit}&page=${mockPage}`;
    expect(global.fetch).toHaveBeenCalledWith(expectedUrl, {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
        ...mockAuthHeader,
      },
    });

    // Verify result
    expect(result).toEqual(mockResponse);
  });

  it("should handle missing authentication", async () => {
    // Mock missing auth header
    tokenService.getAuthHeader.mockResolvedValueOnce(null);

    await expect(
      getAtlasCases(mockSerialNumber, mockPartNumber, mockDateFrom, mockDateTo),
    ).rejects.toThrow("Authentication required. Please log in.");

    // Verify no API call was made
    expect(global.fetch).not.toHaveBeenCalled();
  });

  it("should handle API error responses", async () => {
    const errorCases = [
      {
        status: 401,
        message: "Unauthorized access. Your session may have expired.",
      },
      { status: 404, message: "Atlas case numbers not found." },
      { status: 500, message: "API call failed with status: 500" },
    ];

    for (const errorCase of errorCases) {
      global.fetch.mockReset();
      global.fetch.mockResolvedValueOnce({
        ok: false,
        status: errorCase.status,
      });

      await expect(
        getAtlasCases(
          mockSerialNumber,
          mockPartNumber,
          mockDateFrom,
          mockDateTo,
        ),
      ).rejects.toThrow(errorCase.message);
    }
  });

  it("should handle missing parameters by setting defaults", async () => {
    // Mock fetch response
    global.fetch.mockResolvedValueOnce({
      ok: true,
      json: vi.fn().mockResolvedValueOnce(mockResponse),
    });

    await getAtlasCases(
      mockSerialNumber,
      mockPartNumber,
      mockDateFrom,
      mockDateTo,
    );

    // Verify URL construction with default values for optional parameters
    const expectedUrl = `${mockBaseUrl}/products/atlas-cases?serialNumber=${mockSerialNumber}&partNumber=${mockPartNumber}&dateFrom=${mockDateFrom}&dateTo=${mockDateTo}&limit=80&page=1`;
    expect(global.fetch).toHaveBeenCalledWith(expectedUrl, expect.any(Object));
  });

  it("should handle response validation warning", async () => {
    // Mock console.warn
    const originalWarn = console.warn;
    console.warn = vi.fn();

    // Mock fetch response with invalid structure
    global.fetch.mockResolvedValueOnce({
      ok: true,
      json: vi.fn().mockResolvedValueOnce({ invalidData: true }),
    });

    await getAtlasCases(
      mockSerialNumber,
      mockPartNumber,
      mockDateFrom,
      mockDateTo,
    );

    // Verify warning was logged
    expect(console.warn).toHaveBeenCalledWith(
      "API response does not match expected model structure",
    );

    // Restore console.warn
    console.warn = originalWarn;
  });
});
