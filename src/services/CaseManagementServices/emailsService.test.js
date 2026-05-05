import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { EmailsService } from "./emailsService";
import tokenService from "../TokenService/tokenService";

vi.mock("../TokenService/tokenService", () => ({
  default: {
    getAuthHeader: vi.fn(),
  },
}));

// Store original fetch to restore later
const originalFetch = global.fetch;

describe("EmailsService", () => {
  beforeEach(() => {
    // Mock fetch globally
    global.fetch = vi.fn();
    vi.stubEnv("NODE_ENV", "production"); // Test against real API behavior
    tokenService.getAuthHeader.mockResolvedValue({
      Authorization: "Bearer mock-token",
    });
  });

  afterEach(() => {
    vi.clearAllMocks();
    vi.unstubAllEnvs();
    // Restore original fetch
    global.fetch = originalFetch;
  });

  describe("getCaseEmailThreads", () => {
    it("should return email threads for a case", async () => {
      const mockCaseNumber = "5001234567890ABCDE";
      const mockThreads = [
        {
          emailId: "email-1",
          threadKey: "thread-1",
          fromName: "John Doe",
          fromAddress: "john@example.com",
          subject: "Test Subject",
          createdAt: "2025-12-05T13:22:00Z",
        },
      ];

      global.fetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          data: mockThreads,
          pagination: {
            nextCursor: null,
            hasNext: false,
            hasPrevious: false,
            totalCount: 1,
          },
        }),
      });

      const result = await EmailsService.getCaseEmailThreads(mockCaseNumber, {
        limit: 25,
      });

      expect(result).toHaveProperty("threads");
      expect(result).toHaveProperty("pagination");
      expect(Array.isArray(result.threads)).toBe(true);
      expect(result.threads.length).toBeGreaterThan(0);
      expect(result.threads[0]).toHaveProperty("emailId");
      expect(result.threads[0]).toHaveProperty("threadKey");
      expect(result.threads[0]).toHaveProperty("subject");
    });

    it("should include filter parameter in API call", async () => {
      const mockCaseNumber = "5001234567890ABCDE";

      global.fetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          data: [],
          pagination: {
            nextCursor: null,
            hasNext: false,
            hasPrevious: false,
            totalCount: 0,
          },
        }),
      });

      await EmailsService.getCaseEmailThreads(mockCaseNumber, {
        filter: "Robert",
        limit: 25,
      });

      expect(global.fetch).toHaveBeenCalledWith(
        expect.stringContaining("filter=Robert"),
        expect.any(Object),
      );
    });

    it("should throw error when caseNumber is not provided", async () => {
      await expect(
        EmailsService.getCaseEmailThreads(null, { limit: 25 }),
      ).rejects.toThrow("caseNumber is required");
    });

    it("should throw error when authentication fails", async () => {
      tokenService.getAuthHeader.mockResolvedValue(null);

      await expect(
        EmailsService.getCaseEmailThreads("5001234567890ABCDE", { limit: 25 }),
      ).rejects.toThrow("Authentication required. Please log in.");
    });
  });

  describe("getCaseEmailThreadReplies", () => {
    it("should return thread replies for a specific thread", async () => {
      const mockCaseNumber = "5001234567890ABCDE";
      const mockThreadKey = "thread-9f2d4";
      const mockReplies = [
        {
          emailId: "email-1",
          threadKey: "thread-9f2d4",
          fromName: "John Doe",
          fromAddress: "john@example.com",
          body: "Test body",
          bodyType: "text",
          createdAt: "2025-12-05T13:22:00Z",
        },
      ];

      global.fetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          data: mockReplies,
          pagination: {
            nextCursor: null,
            hasNext: false,
            hasPrevious: false,
            totalCount: 1,
          },
        }),
      });

      const result = await EmailsService.getCaseEmailThreadReplies(
        mockCaseNumber,
        mockThreadKey,
        { limit: 10 },
      );

      expect(result).toHaveProperty("replies");
      expect(result).toHaveProperty("pagination");
      expect(Array.isArray(result.replies)).toBe(true);
      expect(result.replies.length).toBeGreaterThan(0);
      expect(result.replies[0]).toHaveProperty("emailId");
      expect(result.replies[0]).toHaveProperty("body");
      expect(result.replies[0]).toHaveProperty("bodyType");
    });

    it("should throw error when thread is not found", async () => {
      const mockCaseNumber = "5001234567890ABCDE";
      const mockThreadKey = "invalid-thread";

      global.fetch.mockResolvedValueOnce({
        ok: false,
        status: 404,
        json: async () => ({}),
      });

      await expect(
        EmailsService.getCaseEmailThreadReplies(mockCaseNumber, mockThreadKey, {
          limit: 10,
        }),
      ).rejects.toThrow("Thread not found");
    });

    it("should throw error when caseNumber is not provided", async () => {
      await expect(
        EmailsService.getCaseEmailThreadReplies(null, "thread-9f2d4", {
          limit: 10,
        }),
      ).rejects.toThrow("caseNumber is required");
    });

    it("should throw error when threadKey is not provided", async () => {
      await expect(
        EmailsService.getCaseEmailThreadReplies("5001234567890ABCDE", null, {
          limit: 10,
        }),
      ).rejects.toThrow("threadKey is required");
    });
  });
});
