import { describe, it, expect, vi, beforeEach } from "vitest";
import {
  addComment,
  fetchComments,
  formatComment,
  getInitials,
  formatTimestamp,
  debounce,
} from "./TicketCommentsUtils";
import { CasesService } from "../../../../../services/CaseManagementServices/casesService";

vi.mock("../../../../../services/CaseManagementServices/casesService");

describe("TicketCommentsUtils", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(console, "error").mockImplementation(() => {});
  });

  describe("addComment", () => {
    it("should add comment successfully", async () => {
      const mockResponse = {
        id: "comment123",
        body: "Test comment",
        createdBy: "John Doe",
      };

      CasesService.addCaseComment.mockResolvedValue(mockResponse);

      const result = await addComment("CASE123", "Test comment");

      expect(result.success).toBe(true);
      expect(result.comment).toEqual(mockResponse);
      expect(CasesService.addCaseComment).toHaveBeenCalledWith("CASE123", {
        comment: "Test comment",
      });
    });

    it("should trim comment text before sending", async () => {
      CasesService.addCaseComment.mockResolvedValue({});

      await addComment("CASE123", "  Test comment  ");

      expect(CasesService.addCaseComment).toHaveBeenCalledWith("CASE123", {
        comment: "Test comment",
      });
    });

    it("should return error when comment text is empty", async () => {
      const result = await addComment("CASE123", "");

      expect(result.success).toBe(false);
      expect(result.error).toBe("Comment text is required");
    });

    it("should return error when comment text is only whitespace", async () => {
      const result = await addComment("CASE123", "   ");

      expect(result.success).toBe(false);
      expect(result.error).toBe("Comment text is required");
    });

    it("should return error when comment text is null", async () => {
      const result = await addComment("CASE123", null);

      expect(result.success).toBe(false);
      expect(result.error).toBe("Comment text is required");
    });

    it("should handle API error", async () => {
      CasesService.addCaseComment.mockRejectedValue(new Error("API Error"));

      const result = await addComment("CASE123", "Test comment");

      expect(result.success).toBe(false);
      expect(result.error).toBe("API Error");
      expect(console.error).toHaveBeenCalledWith(
        "Error adding comment:",
        expect.any(Error),
      );
    });

    it("should handle error without message", async () => {
      CasesService.addCaseComment.mockRejectedValue({});

      const result = await addComment("CASE123", "Test comment");

      expect(result.success).toBe(false);
      expect(result.error).toBe("Failed to add comment");
    });
  });

  describe("fetchComments", () => {
    it("should fetch comments successfully", async () => {
      const mockResponse = {
        comments: [
          { id: "1", body: "Comment 1" },
          { id: "2", body: "Comment 2" },
        ],
        pagination: {
          nextCursor: "next123",
          prevCursor: null,
          hasNext: true,
          hasPrevious: false,
          totalCount: 10,
        },
      };

      CasesService.getCaseComments.mockResolvedValue(mockResponse);

      const result = await fetchComments("CASE123");

      expect(result.success).toBe(true);
      expect(result.comments).toEqual(mockResponse.comments);
      expect(result.pagination).toEqual(mockResponse.pagination);
      expect(CasesService.getCaseComments).toHaveBeenCalledWith("CASE123", {
        limit: 50,
        sortCreatedAtDesc: true,
      });
    });

    it("should use default options", async () => {
      CasesService.getCaseComments.mockResolvedValue({
        comments: [],
        pagination: {},
      });

      await fetchComments("CASE123");

      expect(CasesService.getCaseComments).toHaveBeenCalledWith("CASE123", {
        limit: 50,
        sortCreatedAtDesc: true,
      });
    });

    it("should include cursor when provided", async () => {
      CasesService.getCaseComments.mockResolvedValue({
        comments: [],
        pagination: {},
      });

      await fetchComments("CASE123", { cursor: "cursor123" });

      expect(CasesService.getCaseComments).toHaveBeenCalledWith("CASE123", {
        limit: 50,
        sortCreatedAtDesc: true,
        cursor: "cursor123",
      });
    });

    it("should include direction when provided", async () => {
      CasesService.getCaseComments.mockResolvedValue({
        comments: [],
        pagination: {},
      });

      await fetchComments("CASE123", { direction: "prev" });

      expect(CasesService.getCaseComments).toHaveBeenCalledWith("CASE123", {
        limit: 50,
        sortCreatedAtDesc: true,
        direction: "prev",
      });
    });

    it("should use custom limit", async () => {
      CasesService.getCaseComments.mockResolvedValue({
        comments: [],
        pagination: {},
      });

      await fetchComments("CASE123", { limit: 25 });

      expect(CasesService.getCaseComments).toHaveBeenCalledWith("CASE123", {
        limit: 25,
        sortCreatedAtDesc: true,
      });
    });

    it("should use custom sort order", async () => {
      CasesService.getCaseComments.mockResolvedValue({
        comments: [],
        pagination: {},
      });

      await fetchComments("CASE123", { sortCreatedAtDesc: false });

      expect(CasesService.getCaseComments).toHaveBeenCalledWith("CASE123", {
        limit: 50,
        sortCreatedAtDesc: false,
      });
    });

    it("should handle API error", async () => {
      CasesService.getCaseComments.mockRejectedValue(new Error("API Error"));

      const result = await fetchComments("CASE123");

      expect(result.success).toBe(false);
      expect(result.error).toBe("API Error");
      expect(result.comments).toEqual([]);
      expect(result.pagination).toMatchObject({
        nextCursor: null,
        prevCursor: null,
        hasNext: false,
        hasPrevious: false,
        totalCount: null,
      });
      expect(console.error).toHaveBeenCalledWith(
        "Error fetching comments:",
        expect.any(Error),
      );
    });

    it("should handle error without message", async () => {
      CasesService.getCaseComments.mockRejectedValue({});

      const result = await fetchComments("CASE123");

      expect(result.success).toBe(false);
      expect(result.error).toBe("Failed to load comments");
    });

    it("should handle missing comments in response", async () => {
      CasesService.getCaseComments.mockResolvedValue({
        pagination: {},
      });

      const result = await fetchComments("CASE123");

      expect(result.comments).toEqual([]);
    });

    it("should handle missing pagination in response", async () => {
      CasesService.getCaseComments.mockResolvedValue({
        comments: [{ id: "1" }],
      });

      const result = await fetchComments("CASE123");

      expect(result.pagination).toMatchObject({
        nextCursor: null,
        prevCursor: null,
        hasNext: false,
        hasPrevious: false,
        totalCount: null,
      });
    });
  });

  describe("formatComment", () => {
    it("should format comment with all fields", () => {
      const comment = {
        id: "comment123",
        body: "Test comment",
        createdBy: "John Doe",
        createdAt: "2024-01-01T12:00:00Z",
      };

      const result = formatComment(comment);

      expect(result.id).toBe("comment123");
      expect(result.author).toBe("John Doe");
      expect(result.avatar).toBe("JD");
      expect(result.text).toBe("Test comment");
      expect(result.timestamp).toBeTruthy();
    });

    it("should use commentId as fallback for id", () => {
      const comment = {
        commentId: "comment456",
        body: "Test",
        createdBy: "Jane",
        createdAt: "2024-01-01T12:00:00Z",
      };

      const result = formatComment(comment);

      expect(result.id).toBe("comment456");
    });

    it("should use Unknown for missing createdBy", () => {
      const comment = {
        id: "1",
        body: "Test",
        createdAt: "2024-01-01T12:00:00Z",
      };

      const result = formatComment(comment);

      expect(result.author).toBe("Unknown");
      expect(result.avatar).toBe("UN");
    });

    it("should use empty string for missing body", () => {
      const comment = {
        id: "1",
        createdBy: "John",
        createdAt: "2024-01-01T12:00:00Z",
      };

      const result = formatComment(comment);

      expect(result.text).toBe("");
    });
  });

  describe("getInitials", () => {
    it("should get initials from two-word name", () => {
      expect(getInitials("John Doe")).toBe("JD");
    });

    it("should get initials from three-word name", () => {
      expect(getInitials("John Middle Doe")).toBe("JD");
    });

    it("should get first two letters from single-word name", () => {
      expect(getInitials("John")).toBe("JO");
    });

    it("should return ?? for empty string", () => {
      expect(getInitials("")).toBe("??");
    });

    it("should return ?? for null", () => {
      expect(getInitials(null)).toBe("??");
    });

    it("should handle name with extra spaces", () => {
      expect(getInitials("  John   Doe  ")).toBe("JD");
    });

    it("should uppercase initials", () => {
      expect(getInitials("john doe")).toBe("JD");
    });

    it("should handle single letter names", () => {
      expect(getInitials("J D")).toBe("JD");
    });
  });

  describe("formatTimestamp", () => {
    it("should format timestamp correctly", () => {
      const timestamp = "2024-03-15T14:30:00Z";
      const result = formatTimestamp(timestamp);

      expect(result).toContain("March");
      expect(result).toContain("2024");
    });

    it("should return empty string for null timestamp", () => {
      expect(formatTimestamp(null)).toBe("");
    });

    it("should return empty string for undefined timestamp", () => {
      expect(formatTimestamp(undefined)).toBe("");
    });

    it("should return Invalid Date for invalid date", () => {
      const invalidTimestamp = "invalid-date";
      const result = formatTimestamp(invalidTimestamp);

      expect(result).toBe("Invalid Date");
    });

    it("should format Date object", () => {
      const date = new Date("2024-12-25T10:15:00Z");
      const result = formatTimestamp(date);

      expect(result).toContain("December");
      expect(result).toContain("2024");
    });
  });

  describe("debounce", () => {
    beforeEach(() => {
      vi.useFakeTimers();
    });

    afterEach(() => {
      vi.useRealTimers();
    });

    it("should debounce function calls", () => {
      const fn = vi.fn();
      const debounced = debounce(fn, 100);

      debounced();
      debounced();
      debounced();

      expect(fn).not.toHaveBeenCalled();

      vi.advanceTimersByTime(100);

      expect(fn).toHaveBeenCalledTimes(1);
    });

    it("should pass arguments to debounced function", () => {
      const fn = vi.fn();
      const debounced = debounce(fn, 100);

      debounced("arg1", "arg2");

      vi.advanceTimersByTime(100);

      expect(fn).toHaveBeenCalledWith("arg1", "arg2");
    });

    it("should reset timer on subsequent calls", () => {
      const fn = vi.fn();
      const debounced = debounce(fn, 100);

      debounced();
      vi.advanceTimersByTime(50);
      debounced();
      vi.advanceTimersByTime(50);

      expect(fn).not.toHaveBeenCalled();

      vi.advanceTimersByTime(50);

      expect(fn).toHaveBeenCalledTimes(1);
    });

    it("should cancel pending execution", () => {
      const fn = vi.fn();
      const debounced = debounce(fn, 100);

      debounced();
      debounced.cancel();

      vi.advanceTimersByTime(100);

      expect(fn).not.toHaveBeenCalled();
    });

    it("should handle multiple cancel calls", () => {
      const fn = vi.fn();
      const debounced = debounce(fn, 100);

      debounced();
      debounced.cancel();
      debounced.cancel();

      vi.advanceTimersByTime(100);

      expect(fn).not.toHaveBeenCalled();
    });

    it("should allow execution after cancel", () => {
      const fn = vi.fn();
      const debounced = debounce(fn, 100);

      debounced();
      debounced.cancel();
      debounced();

      vi.advanceTimersByTime(100);

      expect(fn).toHaveBeenCalledTimes(1);
    });
  });
});
