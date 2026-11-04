import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { DraftsService } from "./draftsService";
import tokenService from "../TokenService/tokenService";
import { get } from "../../config/prod-config";
import { API_ROUTES } from "../../enums/apiRoutes";
import { getDraftRequestMapper } from "../DataMappers/resolver";
import { VALID_API_CASE_TYPES } from "../../enums/caseTypes";

vi.mock("../TokenService/tokenService");
vi.mock("../../config/prod-config");
vi.mock("../DataMappers/resolver");
vi.mock("../../enums/caseTypes", async (importOriginal) => {
  const actual = await importOriginal();
  return actual;
});

describe("DraftsService", () => {
  const mockMapper = vi.fn().mockReturnValue({});

  beforeEach(() => {
    vi.clearAllMocks();
    global.fetch = vi.fn();
    get.mockReturnValue("http://api.test");
    getDraftRequestMapper.mockReturnValue(mockMapper);
    vi.spyOn(console, "warn").mockImplementation(() => {});
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe("createDraft", () => {
    it("should create draft successfully", async () => {
      tokenService.getAuthHeader.mockResolvedValue({
        Authorization: "Bearer token",
      });

      const mockDraftData = { productId: "123", description: "Test" };
      const mockMappedData = { product_id: "123", description: "Test" };
      const mockResponse = { draftId: "DRAFT123", status: "created" };

      mockMapper.mockReturnValue(mockMappedData);

      global.fetch.mockResolvedValue({
        ok: true,
        json: async () => mockResponse,
      });

      const result = await DraftsService.createDraft({
        caseType: "Dealer Warranty Claim",
        draftData: mockDraftData,
      });

      expect(result).toEqual(mockResponse);
      expect(mockMapper).toHaveBeenCalledWith(mockDraftData, "Dealer Warranty Claim", {
        recordType: undefined,
      });
      expect(global.fetch).toHaveBeenCalledWith(
        expect.stringContaining(
          `/${API_ROUTES.CASE_MANAGEMENT}/drafts?caseType=Dealer+Warranty+Claim`
        ),
        expect.objectContaining({
          method: "POST",
          headers: expect.objectContaining({
            "Content-Type": "application/json",
            Authorization: "Bearer token",
          }),
          body: JSON.stringify(mockMappedData),
        })
      );
    });

    it("should throw error when not authenticated", async () => {
      tokenService.getAuthHeader.mockResolvedValue(null);

      await expect(
        DraftsService.createDraft({
          caseType: "Dealer Warranty Claim",
          draftData: {},
        })
      ).rejects.toThrow("Authentication required. Please log in.");
    });

    it("should throw error when caseType is missing", async () => {
      tokenService.getAuthHeader.mockResolvedValue({
        Authorization: "Bearer token",
      });

      await expect(DraftsService.createDraft({ draftData: {} })).rejects.toThrow(
        "caseType is required"
      );
    });

    it("should throw error for invalid caseType", async () => {
      tokenService.getAuthHeader.mockResolvedValue({
        Authorization: "Bearer token",
      });

      await expect(
        DraftsService.createDraft({ caseType: "InvalidType", draftData: {} })
      ).rejects.toThrow(`Invalid caseType. Must be one of: ${VALID_API_CASE_TYPES.join(", ")}`);
    });

    it("should accept Service Support Case caseType", async () => {
      tokenService.getAuthHeader.mockResolvedValue({
        Authorization: "Bearer token",
      });

      global.fetch.mockResolvedValue({
        ok: true,
        json: async () => ({}),
      });

      await DraftsService.createDraft({
        caseType: "Service Support Case",
        draftData: {},
      });

      expect(global.fetch).toHaveBeenCalledWith(
        expect.stringContaining("caseType=Service+Support+Case"),
        expect.any(Object)
      );
    });

    it("should accept Support Case caseType", async () => {
      tokenService.getAuthHeader.mockResolvedValue({
        Authorization: "Bearer token",
      });

      global.fetch.mockResolvedValue({
        ok: true,
        json: async () => ({}),
      });

      await DraftsService.createDraft({
        caseType: "Support Case",
        draftData: {},
      });

      expect(global.fetch).toHaveBeenCalledWith(
        expect.stringContaining("caseType=Support+Case"),
        expect.any(Object)
      );
    });

    it("should pass recordType to mapper but not query params for Service Support Case", async () => {
      tokenService.getAuthHeader.mockResolvedValue({
        Authorization: "Bearer token",
      });

      global.fetch.mockResolvedValue({
        ok: true,
        json: async () => ({}),
      });

      await DraftsService.createDraft({
        caseType: "Service Support Case",
        draftData: {},
        recordType: "Administrative Assistance",
      });

      expect(mockMapper).toHaveBeenCalledWith({}, "Service Support Case", {
        recordType: "Administrative Assistance",
      });
      expect(global.fetch).toHaveBeenCalledWith(
        expect.not.stringContaining("recordType=Administrative+Assistance"),
        expect.any(Object)
      );
    });

    it("should handle 401 unauthorized error", async () => {
      tokenService.getAuthHeader.mockResolvedValue({
        Authorization: "Bearer token",
      });

      mockMapper.mockReturnValue({});

      global.fetch.mockResolvedValue({
        ok: false,
        status: 401,
      });

      await expect(
        DraftsService.createDraft({
          caseType: "Dealer Warranty Claim",
          draftData: {},
        })
      ).rejects.toThrow("Unauthorized access. Your session may have expired.");
    });

    it("should handle 403 forbidden error with draft limit", async () => {
      tokenService.getAuthHeader.mockResolvedValue({
        Authorization: "Bearer token",
      });

      mockMapper.mockReturnValue({});

      global.fetch.mockResolvedValue({
        ok: false,
        status: 403,
        json: async () => ({
          error: {
            message: "Draft limit exceeded",
            code: "DRAFT_LIMIT",
          },
        }),
      });

      await expect(
        DraftsService.createDraft({
          caseType: "Dealer Warranty Claim",
          draftData: {},
        })
      ).rejects.toMatchObject({
        status: 403,
        message: "Draft limit exceeded",
        code: "DRAFT_LIMIT",
      });
    });

    it("should handle 400 bad request error", async () => {
      tokenService.getAuthHeader.mockResolvedValue({
        Authorization: "Bearer token",
      });

      mockMapper.mockReturnValue({});

      global.fetch.mockResolvedValue({
        ok: false,
        status: 400,
        json: async () => ({
          error: {
            message: "Invalid draft data",
            code: "INVALID_DATA",
            details: { field: "productId" },
          },
        }),
      });

      await expect(
        DraftsService.createDraft({
          caseType: "Dealer Warranty Claim",
          draftData: {},
        })
      ).rejects.toMatchObject({
        status: 400,
        message: "Invalid draft data",
        code: "INVALID_DATA",
      });
    });

    it("should use validation detail message for 400 bad request errors", async () => {
      tokenService.getAuthHeader.mockResolvedValue({
        Authorization: "Bearer token",
      });

      mockMapper.mockReturnValue({});

      global.fetch.mockResolvedValue({
        ok: false,
        status: 400,
        json: async () => ({
          error: {
            message: "One or more validation errors occurred.",
            code: "CMN_001",
            details: [
              {
                field: "ContactEmail",
                message: "Contact email must be a valid email address",
                code: "VAL_005",
                attemptedValue: "joo",
              },
            ],
          },
        }),
      });

      await expect(
        DraftsService.createDraft({
          caseType: "Dealer Warranty Claim",
          draftData: {},
        })
      ).rejects.toMatchObject({
        status: 400,
        message: "Contact email must be a valid email address",
        code: "CMN_001",
        details: [
          {
            field: "ContactEmail",
            message: "Contact email must be a valid email address",
            code: "VAL_005",
            attemptedValue: "joo",
          },
        ],
      });
    });

    it("should handle other error statuses", async () => {
      tokenService.getAuthHeader.mockResolvedValue({
        Authorization: "Bearer token",
      });

      mockMapper.mockReturnValue({});

      global.fetch.mockResolvedValue({
        ok: false,
        status: 503,
      });

      await expect(
        DraftsService.createDraft({
          caseType: "Dealer Warranty Claim",
          draftData: {},
        })
      ).rejects.toThrow("API call failed with status: 503");
    });
  });

  describe("getUserDrafts", () => {
    it("should fetch user drafts successfully", async () => {
      tokenService.getAuthHeader.mockResolvedValue({
        Authorization: "Bearer token",
      });

      const mockResponse = {
        drafts: [{ id: "1", caseType: "Dealer Warranty Claim" }],
      };

      global.fetch.mockResolvedValue({
        ok: true,
        json: async () => mockResponse,
      });

      const result = await DraftsService.getUserDrafts();

      expect(result).toEqual(mockResponse);
      expect(global.fetch).toHaveBeenCalledWith(
        `http://api.test/${API_ROUTES.CASE_MANAGEMENT}/drafts?`,
        expect.objectContaining({
          method: "GET",
          headers: expect.objectContaining({
            "Content-Type": "application/json",
            Authorization: "Bearer token",
          }),
        })
      );
    });

    it("should handle filter parameter", async () => {
      tokenService.getAuthHeader.mockResolvedValue({
        Authorization: "Bearer token",
      });

      global.fetch.mockResolvedValue({
        ok: true,
        json: async () => ({ drafts: [] }),
      });

      await DraftsService.getUserDrafts({ filter: "search text" });

      expect(global.fetch).toHaveBeenCalledWith(
        expect.stringContaining("filter=search+text"),
        expect.any(Object)
      );
    });

    it("should handle requestType parameter", async () => {
      tokenService.getAuthHeader.mockResolvedValue({
        Authorization: "Bearer token",
      });

      global.fetch.mockResolvedValue({
        ok: true,
        json: async () => ({ drafts: [] }),
      });

      await DraftsService.getUserDrafts({ requestType: "RMARepair" });

      expect(global.fetch).toHaveBeenCalledWith(
        expect.stringContaining("requestType=RMARepair"),
        expect.any(Object)
      );
    });

    it("should filter out undefined and null params", async () => {
      tokenService.getAuthHeader.mockResolvedValue({
        Authorization: "Bearer token",
      });

      global.fetch.mockResolvedValue({
        ok: true,
        json: async () => ({ drafts: [] }),
      });

      await DraftsService.getUserDrafts({
        filter: "test",
        undefinedParam: undefined,
        nullParam: null,
      });

      const fetchCall = global.fetch.mock.calls[0][0];
      expect(fetchCall).toContain("filter=test");
      expect(fetchCall).not.toContain("undefinedParam");
      expect(fetchCall).not.toContain("nullParam");
    });

    it("should throw error when not authenticated", async () => {
      tokenService.getAuthHeader.mockResolvedValue(null);

      await expect(DraftsService.getUserDrafts()).rejects.toThrow(
        "Authentication required. Please log in."
      );
    });

    it("should handle 401 unauthorized error", async () => {
      tokenService.getAuthHeader.mockResolvedValue({
        Authorization: "Bearer token",
      });

      global.fetch.mockResolvedValue({
        ok: false,
        status: 401,
      });

      await expect(DraftsService.getUserDrafts()).rejects.toThrow(
        "Unauthorized access. Your session may have expired."
      );
    });

    it("should handle other error statuses", async () => {
      tokenService.getAuthHeader.mockResolvedValue({
        Authorization: "Bearer token",
      });

      global.fetch.mockResolvedValue({
        ok: false,
        status: 500,
      });

      await expect(DraftsService.getUserDrafts()).rejects.toThrow(
        "API call failed with status: 500"
      );
    });
  });

  describe("getDraftById", () => {
    it("should fetch draft by ID successfully", async () => {
      tokenService.getAuthHeader.mockResolvedValue({
        Authorization: "Bearer token",
      });

      const mockDraft = {
        draftId: "DRAFT123",
        caseType: "Dealer Warranty Claim",
      };

      global.fetch.mockResolvedValue({
        ok: true,
        json: async () => mockDraft,
      });

      const result = await DraftsService.getDraftById("DRAFT123");

      expect(result).toEqual(mockDraft);
      expect(global.fetch).toHaveBeenCalledWith(
        `http://api.test/${API_ROUTES.CASE_MANAGEMENT}/drafts/DRAFT123`,
        expect.objectContaining({
          method: "GET",
          headers: expect.objectContaining({
            "Content-Type": "application/json",
            Authorization: "Bearer token",
          }),
        })
      );
    });

    it("should throw error when not authenticated", async () => {
      tokenService.getAuthHeader.mockResolvedValue(null);

      await expect(DraftsService.getDraftById("DRAFT123")).rejects.toThrow(
        "Authentication required. Please log in."
      );
    });

    it("should throw error when draftId is missing", async () => {
      tokenService.getAuthHeader.mockResolvedValue({
        Authorization: "Bearer token",
      });

      await expect(DraftsService.getDraftById()).rejects.toThrow("draftId is required");
    });

    it("should handle 401 unauthorized error", async () => {
      tokenService.getAuthHeader.mockResolvedValue({
        Authorization: "Bearer token",
      });

      global.fetch.mockResolvedValue({
        ok: false,
        status: 401,
      });

      await expect(DraftsService.getDraftById("DRAFT123")).rejects.toThrow(
        "Unauthorized access. Your session may have expired."
      );
    });

    it("should handle 404 not found error", async () => {
      tokenService.getAuthHeader.mockResolvedValue({
        Authorization: "Bearer token",
      });

      global.fetch.mockResolvedValue({
        ok: false,
        status: 404,
      });

      await expect(DraftsService.getDraftById("DRAFT123")).rejects.toThrow("Draft not found");
    });

    it("should handle 403 forbidden error", async () => {
      tokenService.getAuthHeader.mockResolvedValue({
        Authorization: "Bearer token",
      });

      global.fetch.mockResolvedValue({
        ok: false,
        status: 403,
      });

      await expect(DraftsService.getDraftById("DRAFT123")).rejects.toThrow(
        "Forbidden. You don't have permission to access this draft."
      );
    });

    it("should handle 400 bad request error", async () => {
      tokenService.getAuthHeader.mockResolvedValue({
        Authorization: "Bearer token",
      });

      global.fetch.mockResolvedValue({
        ok: false,
        status: 400,
        json: async () => ({
          error: {
            message: "Invalid draft ID format",
            code: "INVALID_ID",
          },
        }),
      });

      await expect(DraftsService.getDraftById("INVALID")).rejects.toMatchObject({
        status: 400,
        message: "Invalid draft ID format",
        code: "INVALID_ID",
      });
    });

    it("should handle other error statuses", async () => {
      tokenService.getAuthHeader.mockResolvedValue({
        Authorization: "Bearer token",
      });

      global.fetch.mockResolvedValue({
        ok: false,
        status: 503,
      });

      await expect(DraftsService.getDraftById("DRAFT123")).rejects.toThrow(
        "API call failed with status: 503"
      );
    });
  });

  describe("updateDraft", () => {
    it("should update draft successfully", async () => {
      tokenService.getAuthHeader.mockResolvedValue({
        Authorization: "Bearer token",
      });

      const mockDraftData = { productId: "123", description: "Updated" };
      const mockMappedData = { product_id: "123", description: "Updated" };

      mockMapper.mockReturnValue(mockMappedData);

      global.fetch.mockResolvedValue({
        ok: true,
      });

      const result = await DraftsService.updateDraft({
        draftId: "DRAFT123",
        caseType: "Dealer Warranty Claim",
        draftData: mockDraftData,
      });

      expect(result).toBeUndefined();
      expect(mockMapper).toHaveBeenCalledWith(mockDraftData, "Dealer Warranty Claim", {
        recordType: undefined,
      });
      expect(global.fetch).toHaveBeenCalledWith(
        expect.stringContaining(
          `/${API_ROUTES.CASE_MANAGEMENT}/drafts/DRAFT123?caseType=Dealer+Warranty+Claim`
        ),
        expect.objectContaining({
          method: "PUT",
          headers: expect.objectContaining({
            "Content-Type": "application/json",
            Authorization: "Bearer token",
          }),
          body: JSON.stringify(mockMappedData),
        })
      );
    });

    it("should throw error when not authenticated", async () => {
      tokenService.getAuthHeader.mockResolvedValue(null);

      await expect(
        DraftsService.updateDraft({
          draftId: "DRAFT123",
          caseType: "Dealer Warranty Claim",
          draftData: {},
        })
      ).rejects.toThrow("Authentication required. Please log in.");
    });

    it("should throw error when draftId is missing", async () => {
      tokenService.getAuthHeader.mockResolvedValue({
        Authorization: "Bearer token",
      });

      await expect(
        DraftsService.updateDraft({
          caseType: "Dealer Warranty Claim",
          draftData: {},
        })
      ).rejects.toThrow("draftId is required");
    });

    it("should throw error when caseType is missing", async () => {
      tokenService.getAuthHeader.mockResolvedValue({
        Authorization: "Bearer token",
      });

      await expect(
        DraftsService.updateDraft({ draftId: "DRAFT123", draftData: {} })
      ).rejects.toThrow("caseType is required");
    });

    it("should throw error for invalid caseType", async () => {
      tokenService.getAuthHeader.mockResolvedValue({
        Authorization: "Bearer token",
      });

      await expect(
        DraftsService.updateDraft({
          draftId: "DRAFT123",
          caseType: "InvalidType",
          draftData: {},
        })
      ).rejects.toThrow(`Invalid caseType. Must be one of: ${VALID_API_CASE_TYPES.join(", ")}`);
    });

    it("should handle 401 unauthorized error", async () => {
      tokenService.getAuthHeader.mockResolvedValue({
        Authorization: "Bearer token",
      });

      mockMapper.mockReturnValue({});

      global.fetch.mockResolvedValue({
        ok: false,
        status: 401,
      });

      await expect(
        DraftsService.updateDraft({
          draftId: "DRAFT123",
          caseType: "Dealer Warranty Claim",
          draftData: {},
        })
      ).rejects.toThrow("Unauthorized access. Your session may have expired.");
    });

    it("should handle 404 not found error", async () => {
      tokenService.getAuthHeader.mockResolvedValue({
        Authorization: "Bearer token",
      });

      mockMapper.mockReturnValue({});

      global.fetch.mockResolvedValue({
        ok: false,
        status: 404,
      });

      await expect(
        DraftsService.updateDraft({
          draftId: "DRAFT123",
          caseType: "Dealer Warranty Claim",
          draftData: {},
        })
      ).rejects.toThrow("Draft not found");
    });

    it("should handle 403 forbidden error", async () => {
      tokenService.getAuthHeader.mockResolvedValue({
        Authorization: "Bearer token",
      });

      mockMapper.mockReturnValue({});

      global.fetch.mockResolvedValue({
        ok: false,
        status: 403,
      });

      await expect(
        DraftsService.updateDraft({
          draftId: "DRAFT123",
          caseType: "Dealer Warranty Claim",
          draftData: {},
        })
      ).rejects.toThrow("Forbidden. You don't have permission to update this draft.");
    });

    it("should handle 400 bad request error", async () => {
      tokenService.getAuthHeader.mockResolvedValue({
        Authorization: "Bearer token",
      });

      mockMapper.mockReturnValue({});

      global.fetch.mockResolvedValue({
        ok: false,
        status: 400,
        json: async () => ({
          error: {
            message: "Invalid update data",
            code: "INVALID_UPDATE",
            details: { field: "status" },
          },
        }),
      });

      await expect(
        DraftsService.updateDraft({
          draftId: "DRAFT123",
          caseType: "Dealer Warranty Claim",
          draftData: {},
        })
      ).rejects.toMatchObject({
        status: 400,
        message: "Invalid update data",
        code: "INVALID_UPDATE",
      });
    });

    it("should use validation detail message for 400 update errors", async () => {
      tokenService.getAuthHeader.mockResolvedValue({
        Authorization: "Bearer token",
      });

      mockMapper.mockReturnValue({});

      global.fetch.mockResolvedValue({
        ok: false,
        status: 400,
        json: async () => ({
          error: {
            message: "One or more validation errors occurred.",
            code: "CMN_001",
            details: [
              {
                field: "ContactEmail",
                message: "Contact email must be a valid email address",
                code: "VAL_005",
                attemptedValue: "joo",
              },
            ],
          },
        }),
      });

      await expect(
        DraftsService.updateDraft({
          draftId: "DRAFT123",
          caseType: "Dealer Warranty Claim",
          draftData: {},
        })
      ).rejects.toMatchObject({
        status: 400,
        message: "Contact email must be a valid email address",
        code: "CMN_001",
        details: [
          {
            field: "ContactEmail",
            message: "Contact email must be a valid email address",
            code: "VAL_005",
            attemptedValue: "joo",
          },
        ],
      });
    });

    it("should handle other error statuses", async () => {
      tokenService.getAuthHeader.mockResolvedValue({
        Authorization: "Bearer token",
      });

      mockMapper.mockReturnValue({});

      global.fetch.mockResolvedValue({
        ok: false,
        status: 503,
      });

      await expect(
        DraftsService.updateDraft({
          draftId: "DRAFT123",
          caseType: "Dealer Warranty Claim",
          draftData: {},
        })
      ).rejects.toThrow("API call failed with status: 503");
    });
  });

  describe("deleteDraft", () => {
    it("should delete draft successfully", async () => {
      tokenService.getAuthHeader.mockResolvedValue({
        Authorization: "Bearer token",
      });

      global.fetch.mockResolvedValue({
        ok: true,
      });

      const result = await DraftsService.deleteDraft("DRAFT123");

      expect(result).toBeUndefined();
      expect(global.fetch).toHaveBeenCalledWith(
        `http://api.test/${API_ROUTES.CASE_MANAGEMENT}/drafts/DRAFT123`,
        expect.objectContaining({
          method: "DELETE",
          headers: expect.objectContaining({
            "Content-Type": "application/json",
            Authorization: "Bearer token",
          }),
        })
      );
    });

    it("should throw error when not authenticated", async () => {
      tokenService.getAuthHeader.mockResolvedValue(null);

      await expect(DraftsService.deleteDraft("DRAFT123")).rejects.toThrow(
        "Authentication required. Please log in."
      );
    });

    it("should throw error when draftId is missing", async () => {
      tokenService.getAuthHeader.mockResolvedValue({
        Authorization: "Bearer token",
      });

      await expect(DraftsService.deleteDraft()).rejects.toThrow("draftId is required");
    });

    it("should handle 401 unauthorized error", async () => {
      tokenService.getAuthHeader.mockResolvedValue({
        Authorization: "Bearer token",
      });

      global.fetch.mockResolvedValue({
        ok: false,
        status: 401,
      });

      await expect(DraftsService.deleteDraft("DRAFT123")).rejects.toThrow(
        "Unauthorized access. Your session may have expired."
      );
    });

    it("should handle 404 not found error", async () => {
      tokenService.getAuthHeader.mockResolvedValue({
        Authorization: "Bearer token",
      });

      global.fetch.mockResolvedValue({
        ok: false,
        status: 404,
      });

      await expect(DraftsService.deleteDraft("DRAFT123")).rejects.toThrow("Draft not found");
    });

    it("should handle 403 forbidden error", async () => {
      tokenService.getAuthHeader.mockResolvedValue({
        Authorization: "Bearer token",
      });

      global.fetch.mockResolvedValue({
        ok: false,
        status: 403,
      });

      await expect(DraftsService.deleteDraft("DRAFT123")).rejects.toThrow(
        "Forbidden. You don't have permission to delete this draft."
      );
    });

    it("should handle 409 conflict error", async () => {
      tokenService.getAuthHeader.mockResolvedValue({
        Authorization: "Bearer token",
      });

      global.fetch.mockResolvedValue({
        ok: false,
        status: 409,
        json: async () => ({
          error: {
            message: "Draft already submitted",
            code: "ALREADY_SUBMITTED",
          },
        }),
      });

      await expect(DraftsService.deleteDraft("DRAFT123")).rejects.toMatchObject({
        status: 409,
        message: "Draft already submitted",
        code: "ALREADY_SUBMITTED",
      });
    });

    it("should handle 400 bad request error", async () => {
      tokenService.getAuthHeader.mockResolvedValue({
        Authorization: "Bearer token",
      });

      global.fetch.mockResolvedValue({
        ok: false,
        status: 400,
        json: async () => ({
          error: {
            message: "Invalid draft ID",
            code: "INVALID_ID",
          },
        }),
      });

      await expect(DraftsService.deleteDraft("INVALID")).rejects.toMatchObject({
        status: 400,
        message: "Invalid draft ID",
        code: "INVALID_ID",
      });
    });

    it("should handle other error statuses", async () => {
      tokenService.getAuthHeader.mockResolvedValue({
        Authorization: "Bearer token",
      });

      global.fetch.mockResolvedValue({
        ok: false,
        status: 503,
      });

      await expect(DraftsService.deleteDraft("DRAFT123")).rejects.toThrow(
        "API call failed with status: 503"
      );
    });
  });
});
