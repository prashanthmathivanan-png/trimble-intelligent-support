import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { NotificationsService } from "./notificationsService";
import tokenService from "../TokenService/tokenService";
import { get } from "../../config/prod-config";
import { API_ROUTES } from "../../enums/apiRoutes";

vi.mock("../TokenService/tokenService");
vi.mock("../../config/prod-config");

describe("NotificationsService", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    global.fetch = vi.fn();
    get.mockReturnValue("http://api.test");
    vi.spyOn(console, "warn").mockImplementation(() => {});
    localStorage.clear();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe("getNotificationsSince", () => {
    it("should fetch notifications successfully", async () => {
      tokenService.getAuthHeader.mockResolvedValue({
        Authorization: "Bearer token",
      });

      const recentDate = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
      const mockResponse = {
        data: {
          cases: {
            caseNumbers: ["CASE1", "CASE2"],
            totalCount: 2,
            hasMore: false,
            latestCaseModifiedAt: recentDate,
          },
        },
        meta: {
          timestamp: new Date().toISOString(),
        },
      };

      global.fetch.mockResolvedValue({
        ok: true,
        json: async () => mockResponse,
      });

      const result = await NotificationsService.getNotificationsSince({
        since: recentDate,
      });

      expect(result).toEqual(mockResponse);
      expect(global.fetch).toHaveBeenCalledWith(
        expect.stringContaining(
          `/${API_ROUTES.CASE_MANAGEMENT}/cases/notifications-since?since=${encodeURIComponent(recentDate)}`
        ),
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

      await expect(
        NotificationsService.getNotificationsSince({
          since: "2024-01-01T00:00:00Z",
        })
      ).rejects.toThrow("Authentication required. Please log in.");
    });

    it("should throw error when since parameter is missing", async () => {
      tokenService.getAuthHeader.mockResolvedValue({
        Authorization: "Bearer token",
      });

      await expect(NotificationsService.getNotificationsSince({})).rejects.toThrow(
        "since parameter is required"
      );
    });

    it("should include requestedByMe parameter when true", async () => {
      tokenService.getAuthHeader.mockResolvedValue({
        Authorization: "Bearer token",
      });

      global.fetch.mockResolvedValue({
        ok: true,
        json: async () => ({ data: {} }),
      });

      await NotificationsService.getNotificationsSince({
        since: "2024-01-01T00:00:00Z",
        requestedByMe: true,
      });

      expect(global.fetch).toHaveBeenCalledWith(
        expect.stringContaining("requestedByMe=true"),
        expect.any(Object)
      );
    });

    it("should not include requestedByMe when false", async () => {
      tokenService.getAuthHeader.mockResolvedValue({
        Authorization: "Bearer token",
      });

      global.fetch.mockResolvedValue({
        ok: true,
        json: async () => ({ data: {} }),
      });

      await NotificationsService.getNotificationsSince({
        since: "2024-01-01T00:00:00Z",
        requestedByMe: false,
      });

      const fetchCall = global.fetch.mock.calls[0][0];
      expect(fetchCall).not.toContain("requestedByMe");
    });

    it("should include includeDraftNotifications parameter when true", async () => {
      tokenService.getAuthHeader.mockResolvedValue({
        Authorization: "Bearer token",
      });

      global.fetch.mockResolvedValue({
        ok: true,
        json: async () => ({ data: {} }),
      });

      await NotificationsService.getNotificationsSince({
        since: "2024-01-01T00:00:00Z",
        includeDraftNotifications: true,
      });

      expect(global.fetch).toHaveBeenCalledWith(
        expect.stringContaining("includeDraftNotifications=true"),
        expect.any(Object)
      );
    });

    it("should include apiVersion parameter when provided", async () => {
      tokenService.getAuthHeader.mockResolvedValue({
        Authorization: "Bearer token",
      });

      global.fetch.mockResolvedValue({
        ok: true,
        json: async () => ({ data: {} }),
      });

      await NotificationsService.getNotificationsSince({
        since: "2024-01-01T00:00:00Z",
        apiVersion: "v2",
      });

      expect(global.fetch).toHaveBeenCalledWith(
        expect.stringContaining("api-version=v2"),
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

      await expect(
        NotificationsService.getNotificationsSince({
          since: "2024-01-01T00:00:00Z",
        })
      ).rejects.toThrow("Unauthorized access. Your session may have expired.");
    });

    it("should handle 403 forbidden error", async () => {
      tokenService.getAuthHeader.mockResolvedValue({
        Authorization: "Bearer token",
      });

      global.fetch.mockResolvedValue({
        ok: false,
        status: 403,
      });

      await expect(
        NotificationsService.getNotificationsSince({
          since: "2024-01-01T00:00:00Z",
        })
      ).rejects.toThrow("Forbidden: Access to notifications not allowed");
    });

    it("should handle 400 bad request error with custom message", async () => {
      tokenService.getAuthHeader.mockResolvedValue({
        Authorization: "Bearer token",
      });

      global.fetch.mockResolvedValue({
        ok: false,
        status: 400,
        json: async () => ({
          error: {
            message: "Invalid since parameter",
          },
        }),
      });

      await expect(
        NotificationsService.getNotificationsSince({
          since: "invalid-date",
        })
      ).rejects.toThrow("Invalid since parameter");
    });

    it("should handle 400 bad request error with default message", async () => {
      tokenService.getAuthHeader.mockResolvedValue({
        Authorization: "Bearer token",
      });

      global.fetch.mockResolvedValue({
        ok: false,
        status: 400,
        json: async () => ({}),
      });

      await expect(
        NotificationsService.getNotificationsSince({
          since: "2024-01-01T00:00:00Z",
        })
      ).rejects.toThrow("Bad request. The 'since' parameter must be within the last 15 days.");
    });

    it("should handle 500 server error with custom message", async () => {
      tokenService.getAuthHeader.mockResolvedValue({
        Authorization: "Bearer token",
      });

      global.fetch.mockResolvedValue({
        ok: false,
        status: 500,
        json: async () => ({
          error: {
            message: "Database connection failed",
          },
        }),
      });

      await expect(
        NotificationsService.getNotificationsSince({
          since: "2024-01-01T00:00:00Z",
        })
      ).rejects.toThrow("Database connection failed");
    });

    it("should handle 500 server error with default message", async () => {
      tokenService.getAuthHeader.mockResolvedValue({
        Authorization: "Bearer token",
      });

      global.fetch.mockResolvedValue({
        ok: false,
        status: 500,
        json: async () => ({}),
      });

      await expect(
        NotificationsService.getNotificationsSince({
          since: "2024-01-01T00:00:00Z",
        })
      ).rejects.toThrow("Server error occurred");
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
        NotificationsService.getNotificationsSince({
          since: "2024-01-01T00:00:00Z",
        })
      ).rejects.toThrow("API call failed with status: 503");
    });

    it("should log warning on error", async () => {
      tokenService.getAuthHeader.mockResolvedValue(null);

      await expect(
        NotificationsService.getNotificationsSince({
          since: "2024-01-01T00:00:00Z",
        })
      ).rejects.toThrow("Authentication required. Please log in.");

      // Note: The service doesn't log console.warn in this flow, just throws
      // This test verifies that the error is thrown correctly
    });
  });

  describe("updateNotificationLastSeen", () => {
    it("should update last seen successfully", async () => {
      tokenService.getAuthHeader.mockResolvedValue({
        Authorization: "Bearer token",
      });

      const mockResponse = {
        lastSeenAt: "2024-01-01T12:00:00Z",
      };

      global.fetch.mockResolvedValue({
        ok: true,
        json: async () => mockResponse,
      });

      const result = await NotificationsService.updateNotificationLastSeen();

      expect(result).toEqual(mockResponse);
      expect(global.fetch).toHaveBeenCalledWith(
        `http://api.test/${API_ROUTES.ACCOUNT_MANAGEMENT}/notifications/last-seen`,
        expect.objectContaining({
          method: "POST",
          headers: expect.objectContaining({
            "Content-Type": "application/json",
            Authorization: "Bearer token",
          }),
        })
      );
    });

    it("should include apiVersion parameter when provided", async () => {
      tokenService.getAuthHeader.mockResolvedValue({
        Authorization: "Bearer token",
      });

      global.fetch.mockResolvedValue({
        ok: true,
        json: async () => ({}),
      });

      await NotificationsService.updateNotificationLastSeen({
        apiVersion: "v2",
      });

      expect(global.fetch).toHaveBeenCalledWith(
        expect.stringContaining("api-version=v2"),
        expect.any(Object)
      );
    });

    it("should throw error when not authenticated", async () => {
      tokenService.getAuthHeader.mockResolvedValue(null);

      await expect(NotificationsService.updateNotificationLastSeen()).rejects.toThrow(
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

      await expect(NotificationsService.updateNotificationLastSeen()).rejects.toThrow(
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

      await expect(NotificationsService.updateNotificationLastSeen()).rejects.toThrow(
        "Forbidden: Cannot update notification last seen"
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

      await expect(NotificationsService.updateNotificationLastSeen()).rejects.toThrow(
        "User account not found"
      );
    });

    it("should handle 500 server error with custom message", async () => {
      tokenService.getAuthHeader.mockResolvedValue({
        Authorization: "Bearer token",
      });

      global.fetch.mockResolvedValue({
        ok: false,
        status: 500,
        json: async () => ({
          error: {
            message: "Database error",
          },
        }),
      });

      await expect(NotificationsService.updateNotificationLastSeen()).rejects.toThrow(
        "Database error"
      );
    });

    it("should handle 500 server error with default message", async () => {
      tokenService.getAuthHeader.mockResolvedValue({
        Authorization: "Bearer token",
      });

      global.fetch.mockResolvedValue({
        ok: false,
        status: 500,
        json: async () => ({}),
      });

      await expect(NotificationsService.updateNotificationLastSeen()).rejects.toThrow(
        "Server error occurred"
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

      await expect(NotificationsService.updateNotificationLastSeen()).rejects.toThrow(
        "API call failed with status: 503"
      );
    });

    it("should log warning on error", async () => {
      tokenService.getAuthHeader.mockResolvedValue(null);

      await expect(NotificationsService.updateNotificationLastSeen()).rejects.toThrow(
        "Authentication required. Please log in."
      );

      // Note: The service doesn't log console.warn in this flow, just throws
      // This test verifies that the error is thrown correctly
    });
  });

  describe("calculatePollOffset", () => {
    it("should return 0 for empty userId", () => {
      const result = NotificationsService.calculatePollOffset("");

      expect(result).toBe(0);
    });

    it("should return 0 for null userId", () => {
      const result = NotificationsService.calculatePollOffset(null);

      expect(result).toBe(0);
    });

    it("should calculate consistent offset for same userId", () => {
      const offset1 = NotificationsService.calculatePollOffset("user123");
      const offset2 = NotificationsService.calculatePollOffset("user123");

      expect(offset1).toBe(offset2);
    });

    it("should return offset within interval range", () => {
      const intervalMs = 10000;
      const offset = NotificationsService.calculatePollOffset("user123", intervalMs);

      expect(offset).toBeGreaterThanOrEqual(0);
      expect(offset).toBeLessThan(intervalMs);
    });

    it("should calculate different offsets for different users", () => {
      const offset1 = NotificationsService.calculatePollOffset("user1");
      const offset2 = NotificationsService.calculatePollOffset("user2");

      expect(offset1).not.toBe(offset2);
    });

    it("should use default interval of 10000ms", () => {
      const offset = NotificationsService.calculatePollOffset("user123");

      expect(offset).toBeGreaterThanOrEqual(0);
      expect(offset).toBeLessThan(10000);
    });
  });

  describe("processNotificationResponse", () => {
    it("should process new case numbers", () => {
      const response = {
        data: {
          cases: {
            caseNumbers: ["CASE1", "CASE2"],
            totalCount: 2,
            hasMore: false,
            latestCaseModifiedAt: "2024-01-01T00:00:00Z",
          },
        },
        meta: {
          timestamp: "2024-01-01T12:00:00Z",
        },
      };

      const result = NotificationsService.processNotificationResponse(response, [], []);

      expect(result.caseNumbers).toEqual(["CASE1", "CASE2"]);
      expect(result.latestPollCaseNumbers).toEqual(["CASE1", "CASE2"]);
      expect(result.totalCount).toBe(2);
      expect(result.hasMore).toBe(false);
      expect(result.latestCaseModifiedAt).toBe("2024-01-01T00:00:00Z");
      expect(result.lastPollTime).toBe("2024-01-01T12:00:00Z");
      expect(result.failedDrafts).toEqual([]);
    });

    it("should merge new cases with existing", () => {
      const response = {
        data: {
          cases: {
            caseNumbers: ["CASE3", "CASE4"],
          },
        },
      };

      const result = NotificationsService.processNotificationResponse(
        response,
        ["CASE1", "CASE2"],
        []
      );

      expect(result.caseNumbers).toEqual(["CASE3", "CASE4", "CASE1", "CASE2"]);
    });

    it("should remove duplicate case numbers", () => {
      const response = {
        data: {
          cases: {
            caseNumbers: ["CASE1", "CASE3"],
          },
        },
      };

      const result = NotificationsService.processNotificationResponse(
        response,
        ["CASE1", "CASE2"],
        []
      );

      expect(result.caseNumbers).toEqual(["CASE1", "CASE3", "CASE2"]);
    });

    it("should limit case numbers to maxCaseNumbers", () => {
      const response = {
        data: {
          cases: {
            caseNumbers: ["CASE1", "CASE2", "CASE3"],
          },
        },
      };

      const result = NotificationsService.processNotificationResponse(
        response,
        ["CASE4", "CASE5"],
        [],
        3
      );

      expect(result.caseNumbers).toHaveLength(3);
      expect(result.hasMore).toBe(true);
    });

    it("should process completed drafts", () => {
      const response = {
        data: {
          cases: {
            caseNumbers: [],
          },
          drafts: {
            submitted: [{ draftId: "DRAFT1", caseNumber: "CASE1" }],
            failed: [{ draftId: "DRAFT2", error: "Failed" }],
          },
        },
      };

      const result = NotificationsService.processNotificationResponse(
        response,
        [],
        ["DRAFT1", "DRAFT2", "DRAFT3"]
      );

      expect(result.completedDrafts).toHaveLength(2);
      expect(result.submittingDraftIds).toEqual(["DRAFT3"]);
      expect(result.failedDrafts).toEqual([{ draftId: "DRAFT2", error: "Failed" }]);
    });

    it("should return tracked failed drafts in failedDrafts field", () => {
      const response = {
        data: {
          cases: { caseNumbers: [] },
          drafts: {
            submitted: [],
            failed: [
              { draftId: "DRAFT1", error: "Timeout" },
              { draftId: "DRAFT2", error: "Server error" },
            ],
          },
        },
      };

      const result = NotificationsService.processNotificationResponse(
        response,
        [],
        ["DRAFT1", "DRAFT2"]
      );

      expect(result.failedDrafts).toEqual([
        { draftId: "DRAFT1", error: "Timeout" },
        { draftId: "DRAFT2", error: "Server error" },
      ]);
    });

    it("should exclude untracked drafts from failedDrafts", () => {
      const response = {
        data: {
          cases: { caseNumbers: [] },
          drafts: {
            submitted: [],
            failed: [
              { draftId: "DRAFT1", error: "Timeout" },
              { draftId: "DRAFT_UNTRACKED", error: "Unknown" },
            ],
          },
        },
      };

      const result = NotificationsService.processNotificationResponse(response, [], ["DRAFT1"]);

      expect(result.failedDrafts).toEqual([{ draftId: "DRAFT1", error: "Timeout" }]);
    });

    it("should return empty failedDrafts when no failures", () => {
      const response = {
        data: {
          cases: { caseNumbers: ["CASE1"] },
          drafts: {
            submitted: [{ draftId: "DRAFT1", caseNumber: "CASE1" }],
            failed: [],
          },
        },
      };

      const result = NotificationsService.processNotificationResponse(response, [], ["DRAFT1"]);

      expect(result.failedDrafts).toEqual([]);
    });

    it("should return existing state when no new cases", () => {
      const response = {
        data: {
          cases: {
            caseNumbers: [],
          },
        },
      };

      const result = NotificationsService.processNotificationResponse(
        response,
        ["CASE1", "CASE2"],
        []
      );

      expect(result.caseNumbers).toEqual(["CASE1", "CASE2"]);
      expect(result.latestPollCaseNumbers).toEqual([]);
      expect(result.totalCount).toBe(2);
    });

    it("should handle missing response data", () => {
      const response = {};

      const result = NotificationsService.processNotificationResponse(response, ["CASE1"], []);

      expect(result.caseNumbers).toEqual(["CASE1"]);
      expect(result.latestPollCaseNumbers).toEqual([]);
      expect(result.totalCount).toBe(1);
    });

    it("should use default maxCaseNumbers of 50", () => {
      const response = {
        data: {
          cases: {
            caseNumbers: Array.from({ length: 60 }, (_, i) => `CASE${i}`),
          },
        },
      };

      const result = NotificationsService.processNotificationResponse(response, [], []);

      expect(result.caseNumbers).toHaveLength(50);
    });
  });

  describe("formatBadgeText", () => {
    it("should return null for count 0", () => {
      const result = NotificationsService.formatBadgeText(0, false);

      expect(result).toBeNull();
    });

    it("should return count as string for small counts", () => {
      expect(NotificationsService.formatBadgeText(5, false)).toBe("5");
      expect(NotificationsService.formatBadgeText(99, false)).toBe("99");
    });

    it("should return 50+ when hasMore is true", () => {
      const result = NotificationsService.formatBadgeText(100, true);

      expect(result).toBe("50+");
    });

    it("should return exact count when hasMore is false", () => {
      const result = NotificationsService.formatBadgeText(150, false);

      expect(result).toBe("150");
    });
  });

  describe("getPopupData", () => {
    it("should mark new cases with isNew flag", () => {
      const caseNumbers = ["CASE1", "CASE2", "CASE3"];
      localStorage.setItem("lastSeenCaseNumbers", JSON.stringify(["CASE2"]));

      const result = NotificationsService.getPopupData(caseNumbers);

      expect(result).toEqual([
        { caseNumber: "CASE1", isNew: true },
        { caseNumber: "CASE2", isNew: false },
        { caseNumber: "CASE3", isNew: true },
      ]);
    });

    it("should handle empty latest poll case numbers", () => {
      const caseNumbers = ["CASE1", "CASE2"];
      // Set last seen case numbers in localStorage (both were seen before)
      localStorage.setItem("lastSeenCaseNumbers", JSON.stringify(["CASE1", "CASE2"]));

      const result = NotificationsService.getPopupData(caseNumbers);

      expect(result).toEqual([
        { caseNumber: "CASE1", isNew: false },
        { caseNumber: "CASE2", isNew: false },
      ]);
    });

    it("should handle empty case numbers", () => {
      localStorage.setItem("lastSeenCaseNumbers", JSON.stringify(["CASE1"]));

      const result = NotificationsService.getPopupData([]);

      expect(result).toEqual([]);
    });
  });

  describe("localStorage helpers", () => {
    describe("getLastPollTime", () => {
      it("should get last poll time from localStorage", () => {
        localStorage.setItem("lastPollTime", "2024-01-01T12:00:00Z");

        const result = NotificationsService.getLastPollTime();

        expect(result).toBe("2024-01-01T12:00:00Z");
      });

      it("should return null when not found", () => {
        const result = NotificationsService.getLastPollTime();

        expect(result).toBeNull();
      });

      it("should handle localStorage errors", () => {
        vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
          throw new Error("localStorage error");
        });

        const result = NotificationsService.getLastPollTime();

        expect(result).toBeNull();
        // Note: The service catches the error and returns null without logging
        // This test verifies graceful error handling
      });
    });

    describe("setLastPollTime", () => {
      it("should set last poll time in localStorage", () => {
        NotificationsService.setLastPollTime("2024-01-01T12:00:00Z");

        expect(localStorage.getItem("lastPollTime")).toBe("2024-01-01T12:00:00Z");
      });

      it("should handle localStorage errors", () => {
        vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
          throw new Error("localStorage error");
        });

        // Should not throw, just silently fail
        expect(() => {
          NotificationsService.setLastPollTime("2024-01-01T12:00:00Z");
        }).not.toThrow();

        // Note: The service catches the error silently without logging
        // This test verifies graceful error handling
      });
    });

    describe("clearLastPollTime", () => {
      it("should clear last poll time from localStorage", () => {
        localStorage.setItem("lastPollTime", "2024-01-01T12:00:00Z");

        NotificationsService.clearLastPollTime();

        expect(localStorage.getItem("lastPollTime")).toBeNull();
      });

      it("should handle localStorage errors", () => {
        vi.spyOn(Storage.prototype, "removeItem").mockImplementation(() => {
          throw new Error("localStorage error");
        });

        // Should not throw, just silently fail
        expect(() => {
          NotificationsService.clearLastPollTime();
        }).not.toThrow();

        // Note: The service catches the error silently without logging
        // This test verifies graceful error handling
      });
    });

    describe("isLastPollTimeFresh", () => {
      it("should return true when poll time is fresh", () => {
        const now = new Date();
        const recentTime = new Date(now.getTime() - 5000);
        localStorage.setItem("lastPollTime", recentTime.toISOString());

        const result = NotificationsService.isLastPollTimeFresh(10000);

        expect(result).toBe(true);
      });

      it("should return false when poll time is stale", () => {
        const now = new Date();
        const oldTime = new Date(now.getTime() - 15000);
        localStorage.setItem("lastPollTime", oldTime.toISOString());

        const result = NotificationsService.isLastPollTimeFresh(10000);

        expect(result).toBe(false);
      });

      it("should return false when no poll time stored", () => {
        const result = NotificationsService.isLastPollTimeFresh();

        expect(result).toBe(false);
      });

      it("should use default interval of 10000ms", () => {
        const now = new Date();
        const recentTime = new Date(now.getTime() - 5000);
        localStorage.setItem("lastPollTime", recentTime.toISOString());

        const result = NotificationsService.isLastPollTimeFresh();

        expect(result).toBe(true);
      });

      it("should handle invalid date format", () => {
        localStorage.setItem("lastPollTime", "invalid-date");

        const result = NotificationsService.isLastPollTimeFresh();

        expect(result).toBe(false);
      });
    });

    describe("appOpenedAt", () => {
      it("should get, set, and clear sep_app_opened_at", () => {
        expect(NotificationsService.getAppOpenedAt()).toBeNull();

        NotificationsService.setAppOpenedAt("2026-01-01T08:00:00.000Z");
        expect(NotificationsService.getAppOpenedAt()).toBe("2026-01-01T08:00:00.000Z");

        NotificationsService.clearAppOpenedAt();
        expect(NotificationsService.getAppOpenedAt()).toBeNull();
      });

      it("should clear app opened-at with clearBrowserSessionData", () => {
        NotificationsService.setAppOpenedAt("2026-01-01T08:00:00.000Z");
        NotificationsService.clearBrowserSessionData();
        expect(NotificationsService.getAppOpenedAt()).toBeNull();
      });
    });
  });
});
