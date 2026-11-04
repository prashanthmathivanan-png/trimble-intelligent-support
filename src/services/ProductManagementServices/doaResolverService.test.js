import { describe, it, expect, vi, beforeEach } from "vitest";
import { resolveRequestReasons } from "./doaResolverService";
import tokenService from "../TokenService/tokenService";
import { API_ROUTES } from "../../enums/apiRoutes";

vi.mock("../TokenService/tokenService", () => ({
  default: { getAuthHeader: vi.fn() },
}));

vi.mock("../../config/prod-config", () => ({
  get: vi.fn(() => "/api"),
}));

describe("doaResolverService", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    global.fetch = vi.fn();
    tokenService.getAuthHeader.mockResolvedValue({ Authorization: "Bearer test-token" });
  });

  describe("resolveRequestReasons", () => {
    it("posts the calculation context and returns the resolved caseType/requestReasons", async () => {
      global.fetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          data: {
            caseType: "RMA Replacement",
            requestReasons: [
              "Part Failure",
              "Discretionary Approval / Customer Satisfaction",
              "Service Bulletin",
            ],
          },
        }),
      });

      const result = await resolveRequestReasons({
        serviceType: "Repair",
        isSerialized: true,
        registrationStatus: "Registered",
        shipDate: "2026-07-10T00:00:00Z",
        outOfBoxFailure: true,
        warranties: [{ policyType: "Factory Warranty" }],
      });

      expect(global.fetch).toHaveBeenCalledWith(
        `/api/${API_ROUTES.PRODUCT_MANAGEMENT}/request-reasons/resolve`,
        expect.objectContaining({
          method: "POST",
          headers: expect.objectContaining({
            "Content-Type": "application/json",
            Authorization: "Bearer test-token",
          }),
        })
      );

      const requestBody = JSON.parse(global.fetch.mock.calls[0][1].body);
      expect(requestBody).toEqual({
        workflowType: "Return Material Authorization",
        serviceType: "Repair",
        isSerialized: true,
        registrationStatus: "Registered",
        shipDate: "2026-07-10T00:00:00Z",
        outOfBoxFailure: true,
        warranties: [{ policyType: "Factory Warranty" }],
      });

      expect(result).toEqual({
        caseType: "RMA Replacement",
        requestReasons: [
          "Part Failure",
          "Discretionary Approval / Customer Satisfaction",
          "Service Bulletin",
        ],
      });
    });

    it("defaults missing context fields to safe values", async () => {
      global.fetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({ data: { caseType: "RMA Repair", requestReasons: [] } }),
      });

      await resolveRequestReasons({});

      const requestBody = JSON.parse(global.fetch.mock.calls[0][1].body);
      expect(requestBody).toEqual({
        workflowType: "Return Material Authorization",
        serviceType: null,
        isSerialized: false,
        registrationStatus: null,
        shipDate: null,
        outOfBoxFailure: false,
        warranties: [],
      });
    });

    it("throws when not authenticated", async () => {
      tokenService.getAuthHeader.mockResolvedValueOnce(null);

      await expect(resolveRequestReasons({})).rejects.toThrow("Authentication required");
      expect(global.fetch).not.toHaveBeenCalled();
    });

    it("throws a session-expired error on 401", async () => {
      global.fetch.mockResolvedValueOnce({ ok: false, status: 401 });

      await expect(resolveRequestReasons({})).rejects.toThrow(
        "Unauthorized access. Your session may have expired."
      );
    });

    it("throws a structured error on 400 with backend error details", async () => {
      global.fetch.mockResolvedValueOnce({
        ok: false,
        status: 400,
        json: async () => ({ error: { message: "workflowType is required" } }),
      });

      await expect(resolveRequestReasons({})).rejects.toThrow("workflowType is required");
    });

    it("throws a generic error for other failure statuses", async () => {
      global.fetch.mockResolvedValueOnce({ ok: false, status: 500 });

      await expect(resolveRequestReasons({})).rejects.toThrow("API call failed with status: 500");
    });

    it("throws when the response is missing the data envelope", async () => {
      global.fetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({}),
      });

      await expect(resolveRequestReasons({})).rejects.toThrow(
        "API response does not match expected model structure"
      );
    });
  });
});
