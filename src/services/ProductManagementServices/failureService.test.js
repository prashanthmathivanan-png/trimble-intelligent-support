import { getFailuresBySymptom } from "./failureService";
import tokenService from "../TokenService/tokenService";
import { get } from "../../config/prod-config";
import { vi, describe, it, expect, beforeEach } from "vitest";
import { API_ROUTES } from "../../enums/apiRoutes";

// Mock the dependencies
vi.mock("../TokenService/tokenService");
vi.mock("../../config/prod-config");

describe("failureService", () => {
  beforeEach(() => {
    // Reset all mocks
    vi.clearAllMocks();

    // Setup default mock implementation
    tokenService.getAuthHeader.mockResolvedValue({
      Authorization: "Bearer fake-token",
    });
    get.mockImplementation((key) => {
      if (key === "API_USE_MOCK") return true;
      if (key === "apiBaseUrl") return "http://localhost/api";
      return null;
    });

    // Mock crypto.randomUUID properly
    vi.spyOn(global.crypto, "randomUUID").mockImplementation(
      () => "3fa85f64-5717-4562-b3fc-2c963f66afa6"
    );

    // Mock global fetch
    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({
        data: [
          {
            failureId: "FAIL001",
            failureName: "Test Failure",
          },
        ],
        meta: {
          version: "1.0",
          timestamp: "2024-01-01T00:00:00Z",
          requestId: "test-request-id",
          correlationId: "test-correlation-id",
          processingTime: "100ms",
        },
      }),
    });
  });

  describe("getFailuresBySymptom", () => {
    it("should return mock data when using mock mode", async () => {
      // Arrange
      const symptomId = "SYM001";
      const partNumber = "PART123";

      // Act
      const result = await getFailuresBySymptom(symptomId, partNumber);

      // Assert
      expect(result).toBeDefined();
      expect(result.data).toBeInstanceOf(Array);
      expect(result.data.length).toBeGreaterThan(0);
      expect(result.data[0]).toHaveProperty("failureId");
      expect(result.data[0]).toHaveProperty("failureName");
      expect(result.meta).toBeDefined();
      expect(result.meta).toHaveProperty("version");
      expect(result.meta).toHaveProperty("timestamp");
    });

    it("should return default mock data for unknown symptom IDs", async () => {
      // Arrange
      const symptomId = "UNKNOWN_SYMPTOM";
      const partNumber = "PART123";

      // Act
      const result = await getFailuresBySymptom(symptomId, partNumber);

      // Assert
      expect(result).toBeDefined();
      expect(result.data).toBeInstanceOf(Array);
      // Should return the default data since the symptom is unknown
      expect(result.data[0]).toHaveProperty("failureName");
    });

    it("should encode symptomId containing slashes and spaces in the URL path", async () => {
      const symptomId = "Power/Lock up/Reboot";
      const partNumber = "78100-36-RS";

      await getFailuresBySymptom(symptomId, partNumber);

      expect(global.fetch).toHaveBeenCalledWith(
        `http://localhost/api/${API_ROUTES.PRODUCT_MANAGEMENT}/symptoms/Power%2FLock%20up%2FReboot/failures?partNumber=78100-36-RS`,
        expect.objectContaining({ method: "GET" })
      );
    });

    it("should throw error when not authenticated", async () => {
      // Arrange
      tokenService.getAuthHeader.mockResolvedValue(null);
      const symptomId = "SYM001";
      const partNumber = "PART123";

      // Act & Assert
      await expect(getFailuresBySymptom(symptomId, partNumber)).rejects.toThrow(
        "Authentication required"
      );
    });
  });
});
