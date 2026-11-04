import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { CasesService } from "./casesService";
import tokenService from "../TokenService/tokenService";
import { get } from "../../config/prod-config";
import { API_ROUTES } from "../../enums/apiRoutes";

vi.mock("../TokenService/tokenService");
vi.mock("../../config/prod-config");

describe("CasesService", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    global.fetch = vi.fn();
    get.mockReturnValue("http://api.test");
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe("getCases", () => {
    it("should fetch cases successfully with default params", async () => {
      tokenService.getAuthHeader.mockResolvedValue({
        Authorization: "Bearer token",
      });

      const mockResponse = {
        cases: [{ id: "1", subject: "Test Case" }],
        nextCursor: "cursor123",
        hasNext: true,
      };

      global.fetch.mockResolvedValue({
        ok: true,
        json: async () => mockResponse,
      });

      const result = await CasesService.getCases();

      expect(result.cases).toEqual(mockResponse.cases);
      expect(result.pagination.nextCursor).toBe("cursor123");
      expect(result.pagination.hasNext).toBe(true);
      expect(global.fetch).toHaveBeenCalledWith(
        expect.stringContaining(`/${API_ROUTES.CASE_MANAGEMENT}/cases?limit=50`),
        expect.objectContaining({
          method: "GET",
          headers: expect.objectContaining({
            "Content-Type": "application/json",
            Authorization: "Bearer token",
          }),
        })
      );
    });

    it("should handle accountId filter", async () => {
      tokenService.getAuthHeader.mockResolvedValue({
        Authorization: "Bearer token",
      });

      global.fetch.mockResolvedValue({
        ok: true,
        json: async () => ({ cases: [] }),
      });

      await CasesService.getCases({ accountId: "ACC123" });

      expect(global.fetch).toHaveBeenCalledWith(
        expect.stringContaining("accountId=ACC123"),
        expect.any(Object)
      );
    });

    it("should handle filter parameter", async () => {
      tokenService.getAuthHeader.mockResolvedValue({
        Authorization: "Bearer token",
      });

      global.fetch.mockResolvedValue({
        ok: true,
        json: async () => ({ cases: [] }),
      });

      await CasesService.getCases({ filter: "search text" });

      expect(global.fetch).toHaveBeenCalledWith(
        expect.stringContaining("filter=search+text"),
        expect.any(Object)
      );
    });

    it("should handle statuses array", async () => {
      tokenService.getAuthHeader.mockResolvedValue({
        Authorization: "Bearer token",
      });

      global.fetch.mockResolvedValue({
        ok: true,
        json: async () => ({ cases: [] }),
      });

      await CasesService.getCases({ statuses: ["open", "closed"] });

      const fetchCall = global.fetch.mock.calls[0][0];
      expect(fetchCall).toContain("statuses=open");
      expect(fetchCall).toContain("statuses=closed");
    });

    it("should handle requestTypes array", async () => {
      tokenService.getAuthHeader.mockResolvedValue({
        Authorization: "Bearer token",
      });

      global.fetch.mockResolvedValue({
        ok: true,
        json: async () => ({ cases: [] }),
      });

      await CasesService.getCases({ requestTypes: ["warranty", "support"] });

      const fetchCall = global.fetch.mock.calls[0][0];
      expect(fetchCall).toContain("requestTypes=warranty");
      expect(fetchCall).toContain("requestTypes=support");
    });

    it("should handle requestedByMe parameter", async () => {
      tokenService.getAuthHeader.mockResolvedValue({
        Authorization: "Bearer token",
      });

      global.fetch.mockResolvedValue({
        ok: true,
        json: async () => ({ cases: [] }),
      });

      await CasesService.getCases({ requestedByMe: true });

      expect(global.fetch).toHaveBeenCalledWith(
        expect.stringContaining("requestedByMe=true"),
        expect.any(Object)
      );
    });

    it("should handle requestedByOthers parameter", async () => {
      tokenService.getAuthHeader.mockResolvedValue({
        Authorization: "Bearer token",
      });

      global.fetch.mockResolvedValue({
        ok: true,
        json: async () => ({ cases: [] }),
      });

      await CasesService.getCases({ requestedByOthers: false });

      expect(global.fetch).toHaveBeenCalledWith(
        expect.stringContaining("requestedByOthers=false"),
        expect.any(Object)
      );
    });

    it("should handle cursor and direction parameters", async () => {
      tokenService.getAuthHeader.mockResolvedValue({
        Authorization: "Bearer token",
      });

      global.fetch.mockResolvedValue({
        ok: true,
        json: async () => ({ cases: [] }),
      });

      await CasesService.getCases({ cursor: "abc123", direction: "next" });

      const fetchCall = global.fetch.mock.calls[0][0];
      expect(fetchCall).toContain("cursor=abc123");
      expect(fetchCall).toContain("direction=next");
    });

    it("should handle custom limit parameter", async () => {
      tokenService.getAuthHeader.mockResolvedValue({
        Authorization: "Bearer token",
      });

      global.fetch.mockResolvedValue({
        ok: true,
        json: async () => ({ cases: [] }),
      });

      await CasesService.getCases({ limit: 100 });

      expect(global.fetch).toHaveBeenCalledWith(
        expect.stringContaining("limit=100"),
        expect.any(Object)
      );
    });

    it("should handle sortKey parameter for newest", async () => {
      tokenService.getAuthHeader.mockResolvedValue({
        Authorization: "Bearer token",
      });

      global.fetch.mockResolvedValue({
        ok: true,
        json: async () => ({ cases: [] }),
      });

      await CasesService.getCases({ sortKey: "newest" });

      expect(global.fetch).toHaveBeenCalledWith(
        expect.stringContaining("sortSubmittedByDesc=true"),
        expect.any(Object)
      );
    });

    it("should handle sortKey parameter for oldest", async () => {
      tokenService.getAuthHeader.mockResolvedValue({
        Authorization: "Bearer token",
      });

      global.fetch.mockResolvedValue({
        ok: true,
        json: async () => ({ cases: [] }),
      });

      await CasesService.getCases({ sortKey: "oldest" });

      expect(global.fetch).toHaveBeenCalledWith(
        expect.stringContaining("sortSubmittedByDesc=false"),
        expect.any(Object)
      );
    });

    it("should handle correlationId parameter", async () => {
      tokenService.getAuthHeader.mockResolvedValue({
        Authorization: "Bearer token",
      });

      global.fetch.mockResolvedValue({
        ok: true,
        json: async () => ({ cases: [] }),
      });

      await CasesService.getCases({ correlationId: "corr-123" });

      expect(global.fetch).toHaveBeenCalledWith(
        expect.stringContaining("correlationId=corr-123"),
        expect.any(Object)
      );
    });

    it("should throw error when not authenticated", async () => {
      tokenService.getAuthHeader.mockResolvedValue(null);

      await expect(CasesService.getCases()).rejects.toThrow(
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

      await expect(CasesService.getCases()).rejects.toThrow(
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

      await expect(CasesService.getCases()).rejects.toThrow("Cases not found");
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
            message: "Invalid parameters",
            code: "INVALID_PARAMS",
            details: { field: "accountId" },
          },
        }),
      });

      await expect(CasesService.getCases()).rejects.toMatchObject({
        status: 400,
        message: "Invalid parameters",
        code: "INVALID_PARAMS",
        details: { field: "accountId" },
      });
    });

    it("should handle 500 server error", async () => {
      tokenService.getAuthHeader.mockResolvedValue({
        Authorization: "Bearer token",
      });

      global.fetch.mockResolvedValue({
        ok: false,
        status: 500,
      });

      await expect(CasesService.getCases()).rejects.toThrow(
        "Server error occurred while fetching cases"
      );
    });

    it("should handle other error statuses", async () => {
      tokenService.getAuthHeader.mockResolvedValue({
        Authorization: "Bearer token",
      });

      global.fetch.mockResolvedValue({
        ok: false,
        status: 503,
      });

      await expect(CasesService.getCases()).rejects.toThrow("API call failed with status: 503");
    });

    it("should handle response with data property", async () => {
      tokenService.getAuthHeader.mockResolvedValue({
        Authorization: "Bearer token",
      });

      global.fetch.mockResolvedValue({
        ok: true,
        json: async () => ({
          data: [{ id: "1" }],
          pagination: {
            nextCursor: "next",
            previousCursor: "prev",
            hasNext: true,
            hasPrevious: false,
            totalCount: 100,
          },
        }),
      });

      const result = await CasesService.getCases();

      expect(result.cases).toEqual([{ id: "1" }]);
      expect(result.pagination.nextCursor).toBe("next");
      expect(result.pagination.prevCursor).toBe("prev");
    });
  });

  describe("getCaseById", () => {
    it("should fetch case by case number successfully", async () => {
      tokenService.getAuthHeader.mockResolvedValue({
        Authorization: "Bearer token",
      });

      const mockCase = { caseNumber: "CASE123", subject: "Test" };

      global.fetch.mockResolvedValue({
        ok: true,
        json: async () => mockCase,
      });

      const result = await CasesService.getCaseById("CASE123");

      expect(result).toEqual(mockCase);
      expect(global.fetch).toHaveBeenCalledWith(
        `http://api.test/${API_ROUTES.CASE_MANAGEMENT}/cases/CASE123`,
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

      await expect(CasesService.getCaseById("CASE123")).rejects.toThrow(
        "Authentication required. Please log in."
      );
    });

    it("should throw error when caseNumber is missing", async () => {
      tokenService.getAuthHeader.mockResolvedValue({
        Authorization: "Bearer token",
      });

      await expect(CasesService.getCaseById()).rejects.toThrow("caseNumber is required");
    });

    it("should handle 401 unauthorized error", async () => {
      tokenService.getAuthHeader.mockResolvedValue({
        Authorization: "Bearer token",
      });

      global.fetch.mockResolvedValue({
        ok: false,
        status: 401,
      });

      await expect(CasesService.getCaseById("CASE123")).rejects.toThrow(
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

      await expect(CasesService.getCaseById("CASE123")).rejects.toThrow("Case not found");
    });

    it("should handle 403 forbidden error", async () => {
      tokenService.getAuthHeader.mockResolvedValue({
        Authorization: "Bearer token",
      });

      global.fetch.mockResolvedValue({
        ok: false,
        status: 403,
      });

      await expect(CasesService.getCaseById("CASE123")).rejects.toThrow(
        "Forbidden. You don't have permission to access this case."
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
            message: "Invalid case number format",
            code: "INVALID_FORMAT",
          },
        }),
      });

      await expect(CasesService.getCaseById("INVALID")).rejects.toMatchObject({
        status: 400,
        message: "Invalid case number format",
        code: "INVALID_FORMAT",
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

      await expect(CasesService.getCaseById("CASE123")).rejects.toThrow(
        "API call failed with status: 503"
      );
    });
  });

  describe("getCaseComments", () => {
    it("should fetch case comments successfully", async () => {
      tokenService.getAuthHeader.mockResolvedValue({
        Authorization: "Bearer token",
      });

      const mockResponse = {
        data: [{ id: "1", body: "Comment 1" }],
        pagination: {
          nextCursor: "next123",
          hasNext: true,
          hasPrevious: false,
        },
      };

      global.fetch.mockResolvedValue({
        ok: true,
        json: async () => mockResponse,
      });

      const result = await CasesService.getCaseComments("CASE123");

      expect(result.comments).toEqual(mockResponse.data);
      expect(result.pagination.nextCursor).toBe("next123");
      expect(global.fetch).toHaveBeenCalledWith(
        expect.stringContaining(`/${API_ROUTES.CASE_MANAGEMENT}/cases/CASE123/comments?limit=50`),
        expect.objectContaining({
          method: "GET",
        })
      );
    });

    it("should throw error when not authenticated", async () => {
      tokenService.getAuthHeader.mockResolvedValue(null);

      await expect(CasesService.getCaseComments("CASE123")).rejects.toThrow(
        "Authentication required. Please log in."
      );
    });

    it("should throw error when caseNumber is missing", async () => {
      tokenService.getAuthHeader.mockResolvedValue({
        Authorization: "Bearer token",
      });

      await expect(CasesService.getCaseComments()).rejects.toThrow("caseNumber is required");
    });

    it("should handle cursor and direction parameters", async () => {
      tokenService.getAuthHeader.mockResolvedValue({
        Authorization: "Bearer token",
      });

      global.fetch.mockResolvedValue({
        ok: true,
        json: async () => ({ data: [] }),
      });

      await CasesService.getCaseComments("CASE123", {
        cursor: "cursor123",
        direction: "prev",
      });

      const fetchCall = global.fetch.mock.calls[0][0];
      expect(fetchCall).toContain("cursor=cursor123");
      expect(fetchCall).toContain("direction=prev");
    });

    it("should handle custom limit parameter", async () => {
      tokenService.getAuthHeader.mockResolvedValue({
        Authorization: "Bearer token",
      });

      global.fetch.mockResolvedValue({
        ok: true,
        json: async () => ({ data: [] }),
      });

      await CasesService.getCaseComments("CASE123", { limit: 25 });

      expect(global.fetch).toHaveBeenCalledWith(
        expect.stringContaining("limit=25"),
        expect.any(Object)
      );
    });

    it("should handle sortCreatedAtDesc parameter", async () => {
      tokenService.getAuthHeader.mockResolvedValue({
        Authorization: "Bearer token",
      });

      global.fetch.mockResolvedValue({
        ok: true,
        json: async () => ({ data: [] }),
      });

      await CasesService.getCaseComments("CASE123", {
        sortCreatedAtDesc: false,
      });

      expect(global.fetch).toHaveBeenCalledWith(
        expect.stringContaining("sortCreatedAtDesc=false"),
        expect.any(Object)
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

      await expect(CasesService.getCaseComments("CASE123")).rejects.toThrow(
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

      await expect(CasesService.getCaseComments("CASE123")).rejects.toThrow("Case not found");
    });

    it("should handle 403 forbidden error", async () => {
      tokenService.getAuthHeader.mockResolvedValue({
        Authorization: "Bearer token",
      });

      global.fetch.mockResolvedValue({
        ok: false,
        status: 403,
      });

      await expect(CasesService.getCaseComments("CASE123")).rejects.toThrow(
        "Forbidden. You don't have permission to access this case."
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
            message: "Invalid cursor",
            code: "INVALID_CURSOR",
            details: { cursor: "invalid" },
          },
        }),
      });

      await expect(CasesService.getCaseComments("CASE123")).rejects.toMatchObject({
        status: 400,
        message: "Invalid cursor",
        code: "INVALID_CURSOR",
      });
    });

    it("should handle 500 server error", async () => {
      tokenService.getAuthHeader.mockResolvedValue({
        Authorization: "Bearer token",
      });

      global.fetch.mockResolvedValue({
        ok: false,
        status: 500,
      });

      await expect(CasesService.getCaseComments("CASE123")).rejects.toThrow(
        "Server error occurred while fetching comments"
      );
    });

    it("should handle other error statuses", async () => {
      tokenService.getAuthHeader.mockResolvedValue({
        Authorization: "Bearer token",
      });

      global.fetch.mockResolvedValue({
        ok: false,
        status: 503,
      });

      await expect(CasesService.getCaseComments("CASE123")).rejects.toThrow(
        "API call failed with status: 503"
      );
    });

    it("should handle response with comments property", async () => {
      tokenService.getAuthHeader.mockResolvedValue({
        Authorization: "Bearer token",
      });

      global.fetch.mockResolvedValue({
        ok: true,
        json: async () => ({
          comments: [{ id: "1" }],
          nextCursor: "next",
        }),
      });

      const result = await CasesService.getCaseComments("CASE123");

      expect(result.comments).toEqual([{ id: "1" }]);
      expect(result.pagination.nextCursor).toBe("next");
    });

    it("should handle various pagination cursor properties", async () => {
      tokenService.getAuthHeader.mockResolvedValue({
        Authorization: "Bearer token",
      });

      global.fetch.mockResolvedValue({
        ok: true,
        json: async () => ({
          data: [],
          previousCursor: "prev",
          prevCursor: "prev2",
          hasPrevious: true,
          totalCount: 50,
        }),
      });

      const result = await CasesService.getCaseComments("CASE123");

      expect(result.pagination.prevCursor).toBe("prev");
      expect(result.pagination.hasPrevious).toBe(true);
      expect(result.pagination.totalCount).toBe(50);
    });
  });

  describe("addCaseComment", () => {
    it("should add comment successfully", async () => {
      tokenService.getAuthHeader.mockResolvedValue({
        Authorization: "Bearer token",
      });

      const mockResponse = { id: "comment123", body: "New comment" };

      global.fetch.mockResolvedValue({
        ok: true,
        json: async () => mockResponse,
      });

      const result = await CasesService.addCaseComment("CASE123", {
        comment: "New comment",
      });

      expect(result).toEqual(mockResponse);
      expect(global.fetch).toHaveBeenCalledWith(
        `http://api.test/${API_ROUTES.CASE_MANAGEMENT}/cases/CASE123/comments`,
        expect.objectContaining({
          method: "POST",
          headers: expect.objectContaining({
            "Content-Type": "application/json",
            Authorization: "Bearer token",
          }),
          body: JSON.stringify({ comment: "New comment" }),
        })
      );
    });

    it("should throw error when not authenticated", async () => {
      tokenService.getAuthHeader.mockResolvedValue(null);

      await expect(CasesService.addCaseComment("CASE123", { comment: "Test" })).rejects.toThrow(
        "Authentication required. Please log in."
      );
    });

    it("should throw error when caseNumber is missing", async () => {
      tokenService.getAuthHeader.mockResolvedValue({
        Authorization: "Bearer token",
      });

      await expect(CasesService.addCaseComment(null, { comment: "Test" })).rejects.toThrow(
        "caseNumber is required"
      );
    });

    it("should throw error when commentBody is missing", async () => {
      tokenService.getAuthHeader.mockResolvedValue({
        Authorization: "Bearer token",
      });

      await expect(CasesService.addCaseComment("CASE123")).rejects.toThrow(
        "Comment body is required"
      );
    });

    it("should throw error when commentBody is not an object", async () => {
      tokenService.getAuthHeader.mockResolvedValue({
        Authorization: "Bearer token",
      });

      await expect(CasesService.addCaseComment("CASE123", "string")).rejects.toThrow(
        "Comment body is required"
      );
    });

    it("should throw error when comment text is empty after trim", async () => {
      tokenService.getAuthHeader.mockResolvedValue({
        Authorization: "Bearer token",
      });

      await expect(CasesService.addCaseComment("CASE123", { comment: "   " })).rejects.toThrow(
        "Comment body text is required"
      );
    });

    it("should trim comment text before sending", async () => {
      tokenService.getAuthHeader.mockResolvedValue({
        Authorization: "Bearer token",
      });

      global.fetch.mockResolvedValue({
        ok: true,
        json: async () => ({}),
      });

      await CasesService.addCaseComment("CASE123", {
        comment: "  Test comment  ",
      });

      expect(global.fetch).toHaveBeenCalledWith(
        expect.any(String),
        expect.objectContaining({
          body: JSON.stringify({
            comment: "Test comment",
          }),
        })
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

      await expect(CasesService.addCaseComment("CASE123", { comment: "Test" })).rejects.toThrow(
        "Unauthorized access. Your session may have expired."
      );
    });

    it("should handle 403 forbidden error", async () => {
      tokenService.getAuthHeader.mockResolvedValue({
        Authorization: "Bearer token",
      });

      global.fetch.mockResolvedValue({
        ok: false,
        status: 403,
      });

      await expect(CasesService.addCaseComment("CASE123", { comment: "Test" })).rejects.toThrow(
        "Forbidden. You don't have permission to add comments to this case."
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

      await expect(CasesService.addCaseComment("CASE123", { comment: "Test" })).rejects.toThrow(
        "Case not found"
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
            message: "Comment too long",
            code: "COMMENT_TOO_LONG",
            details: { maxLength: 1000 },
          },
        }),
      });

      await expect(
        CasesService.addCaseComment("CASE123", { comment: "Test" })
      ).rejects.toMatchObject({
        status: 400,
        message: "Comment too long",
        code: "COMMENT_TOO_LONG",
      });
    });

    it("should handle 500 server error", async () => {
      tokenService.getAuthHeader.mockResolvedValue({
        Authorization: "Bearer token",
      });

      global.fetch.mockResolvedValue({
        ok: false,
        status: 500,
      });

      await expect(CasesService.addCaseComment("CASE123", { comment: "Test" })).rejects.toThrow(
        "Server error occurred while adding comment"
      );
    });

    it("should handle other error statuses", async () => {
      tokenService.getAuthHeader.mockResolvedValue({
        Authorization: "Bearer token",
      });

      global.fetch.mockResolvedValue({
        ok: false,
        status: 503,
      });

      await expect(CasesService.addCaseComment("CASE123", { comment: "Test" })).rejects.toThrow(
        "API call failed with status: 503"
      );
    });
  });

  describe("submitDraft", () => {
    it("should submit draft successfully", async () => {
      tokenService.getAuthHeader.mockResolvedValue({
        Authorization: "Bearer token",
      });

      const mockResponse = { jobId: "job123", status: "accepted" };

      global.fetch.mockResolvedValue({
        ok: true,
        json: async () => mockResponse,
      });

      const result = await CasesService.submitDraft({
        draftId: "DRAFT123",
        accountId: "ACC123",
      });

      expect(result).toEqual(mockResponse);
      expect(global.fetch).toHaveBeenCalledWith(
        expect.stringContaining(
          `/${API_ROUTES.CASE_MANAGEMENT}/drafts/DRAFT123/submit?accountId=ACC123`
        ),
        expect.objectContaining({
          method: "POST",
          headers: expect.objectContaining({
            "Content-Type": "application/json",
            Authorization: "Bearer token",
          }),
        })
      );
    });

    it("should throw error when not authenticated", async () => {
      tokenService.getAuthHeader.mockResolvedValue(null);

      await expect(
        CasesService.submitDraft({ draftId: "DRAFT123", accountId: "ACC123" })
      ).rejects.toThrow("Authentication required. Please log in.");
    });

    it("should throw error when draftId is missing", async () => {
      tokenService.getAuthHeader.mockResolvedValue({
        Authorization: "Bearer token",
      });

      await expect(CasesService.submitDraft({ accountId: "ACC123" })).rejects.toThrow(
        "draftId is required"
      );
    });

    it("should throw error when accountId is missing", async () => {
      tokenService.getAuthHeader.mockResolvedValue({
        Authorization: "Bearer token",
      });

      await expect(CasesService.submitDraft({ draftId: "DRAFT123" })).rejects.toThrow(
        "accountId is required"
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

      await expect(
        CasesService.submitDraft({ draftId: "DRAFT123", accountId: "ACC123" })
      ).rejects.toThrow("Unauthorized access. Your session may have expired.");
    });

    it("should handle 403 forbidden error", async () => {
      tokenService.getAuthHeader.mockResolvedValue({
        Authorization: "Bearer token",
      });

      global.fetch.mockResolvedValue({
        ok: false,
        status: 403,
        json: async () => ({
          error: {
            message: "Access validation failed",
            code: "ACCESS_DENIED",
          },
        }),
      });

      await expect(
        CasesService.submitDraft({ draftId: "DRAFT123", accountId: "ACC123" })
      ).rejects.toMatchObject({
        status: 403,
        message: "Access validation failed",
        code: "ACCESS_DENIED",
      });
    });

    it("should handle 404 not found error", async () => {
      tokenService.getAuthHeader.mockResolvedValue({
        Authorization: "Bearer token",
      });

      global.fetch.mockResolvedValue({
        ok: false,
        status: 404,
      });

      await expect(
        CasesService.submitDraft({ draftId: "DRAFT123", accountId: "ACC123" })
      ).rejects.toThrow("Draft not found");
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

      await expect(
        CasesService.submitDraft({ draftId: "DRAFT123", accountId: "ACC123" })
      ).rejects.toMatchObject({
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
            message: "Invalid draft data",
            code: "INVALID_DATA",
            details: { field: "productId" },
          },
        }),
      });

      await expect(
        CasesService.submitDraft({ draftId: "DRAFT123", accountId: "ACC123" })
      ).rejects.toMatchObject({
        status: 400,
        message: "Invalid draft data",
        code: "INVALID_DATA",
      });
    });

    it("should handle 500 server error", async () => {
      tokenService.getAuthHeader.mockResolvedValue({
        Authorization: "Bearer token",
      });

      global.fetch.mockResolvedValue({
        ok: false,
        status: 500,
      });

      await expect(
        CasesService.submitDraft({ draftId: "DRAFT123", accountId: "ACC123" })
      ).rejects.toThrow("Server error occurred while submitting draft");
    });

    it("should handle other error statuses", async () => {
      tokenService.getAuthHeader.mockResolvedValue({
        Authorization: "Bearer token",
      });

      global.fetch.mockResolvedValue({
        ok: false,
        status: 503,
      });

      await expect(
        CasesService.submitDraft({ draftId: "DRAFT123", accountId: "ACC123" })
      ).rejects.toThrow("API call failed with status: 503");
    });
  });

  describe("getSupportCatalog", () => {
    const mockCatalog = {
      data: {
        items: [
          {
            catalogId: "c-geo-survey",
            businessSectorLabel: "Geospatial",
            businessSectorValue: "GEO",
            coreApplicationLabel: "Survey",
            coreApplicationValue: "SURVEY",
            recordTypeId: "rt-survey",
          },
        ],
      },
      meta: { requestId: "req-1" },
    };

    it("fetches the Support catalog with auth header", async () => {
      tokenService.getAuthHeader.mockResolvedValue({
        Authorization: "Bearer token",
      });
      global.fetch.mockResolvedValue({
        ok: true,
        json: async () => mockCatalog,
      });

      const result = await CasesService.getSupportCatalog();

      expect(result.items).toEqual(mockCatalog.data.items);
      expect(result.meta).toEqual(mockCatalog.meta);
      expect(global.fetch).toHaveBeenCalledWith(
        `http://api.test/${API_ROUTES.CASE_MANAGEMENT}/cases/support/catalog`,
        expect.objectContaining({
          method: "GET",
          headers: expect.objectContaining({
            "Content-Type": "application/json",
            Authorization: "Bearer token",
          }),
        })
      );
    });

    it("includes api-version when provided", async () => {
      tokenService.getAuthHeader.mockResolvedValue({
        Authorization: "Bearer token",
      });
      global.fetch.mockResolvedValue({
        ok: true,
        json: async () => mockCatalog,
      });

      await CasesService.getSupportCatalog({ apiVersion: "v1" });

      expect(global.fetch).toHaveBeenCalledWith(
        expect.stringContaining("api-version=v1"),
        expect.any(Object)
      );
    });

    it("throws when not authenticated", async () => {
      tokenService.getAuthHeader.mockResolvedValue(null);

      await expect(CasesService.getSupportCatalog()).rejects.toThrow("Authentication required");
    });

    it("handles 401 unauthorized", async () => {
      tokenService.getAuthHeader.mockResolvedValue({
        Authorization: "Bearer token",
      });
      global.fetch.mockResolvedValue({ ok: false, status: 401 });

      await expect(CasesService.getSupportCatalog()).rejects.toThrow("Unauthorized access");
    });

    it("handles 403 forbidden", async () => {
      tokenService.getAuthHeader.mockResolvedValue({
        Authorization: "Bearer token",
      });
      global.fetch.mockResolvedValue({ ok: false, status: 403 });

      await expect(CasesService.getSupportCatalog()).rejects.toThrow("Forbidden");
    });

    it("handles 500 server error", async () => {
      tokenService.getAuthHeader.mockResolvedValue({
        Authorization: "Bearer token",
      });
      global.fetch.mockResolvedValue({ ok: false, status: 500 });

      await expect(CasesService.getSupportCatalog()).rejects.toThrow(
        "Server error occurred while fetching the Support catalog"
      );
    });
  });
});
