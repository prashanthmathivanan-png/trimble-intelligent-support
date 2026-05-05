/**
 * NotificationsService - Pure API Service
 *
 * This service handles ONLY API calls and utility functions.
 * State management is handled by NotificationProvider (React Context).
 */

import tokenService from "../TokenService/tokenService";
import { get } from "../../config/prod-config";

export const NotificationsService = {
  // ========================================
  // API METHODS
  // ========================================

  /**
   * Get notifications since a given timestamp
   * Returns case and draft notifications since the specified time
   *
   * @param {Object} params - Request parameters
   * @param {string} params.since - REQUIRED. Return notifications after this time (ISO8601 UTC).
   *                                Must be within the last 15 days. Example: 2026-01-28T10:00:00Z
   * @param {boolean} params.requestedByMe - If true, filter cases to where requester is the current user. Default: false
   * @param {boolean} params.includeDraftNotifications - If true, include draft submission results. Default: false
   * @param {string} params.apiVersion - API version (optional)
   * @returns {Promise<Object>} Response with notifications data
   */
  getNotificationsSince: async ({
    since,
    requestedByMe = false,
    includeDraftNotifications = false,
    apiVersion,
  }) => {
    try {
      const authHeader = await tokenService.getAuthHeader();

      if (!authHeader) {
        throw new Error("Authentication required. Please log in.");
      }

      if (!since) {
        throw new Error("since parameter is required");
      }

      const baseApiUrl = get("apiBaseUrl") || "/api";
      const queryParams = new URLSearchParams();

      queryParams.append("since", since);

      if (requestedByMe) {
        queryParams.append("requestedByMe", "true");
      }

      if (includeDraftNotifications) {
        queryParams.append("includeDraftNotifications", "true");
      }

      if (apiVersion) {
        queryParams.append("api-version", apiVersion);
      }

      const url = `${baseApiUrl}/cases/notifications-since?${queryParams.toString()}`;

      const response = await fetch(url, {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
          ...authHeader,
        },
      });

      if (!response.ok) {
        const errorHandlers = {
          401: () =>
            new Error("Unauthorized access. Your session may have expired."),
          403: () =>
            new Error("Forbidden: Access to notifications not allowed"),
          400: async () => {
            const errorData = await response.json().catch(() => ({}));
            return new Error(
              errorData.error?.message ||
                "Bad request. The 'since' parameter must be within the last 15 days.",
            );
          },
          500: async () => {
            const errorData = await response.json().catch(() => ({}));
            return new Error(
              errorData.error?.message || "Server error occurred",
            );
          },
        };

        const handler = errorHandlers[response.status];
        if (handler) {
          throw await handler();
        }
        throw new Error(`API call failed with status: ${response.status}`);
      }

      const data = await response.json();
      return data;
    } catch (error) {
      console.warn("Error fetching notifications:", error);
      throw error;
    }
  },

  /**
   * Update the notification last seen timestamp for the authenticated user
   * Called when the user taps the notification bell icon to acknowledge viewing notifications
   *
   * @param {Object} params - Request parameters
   * @param {string} params.apiVersion - API version (optional)
   * @returns {Promise<Object>} Response with updated last seen timestamp
   */
  updateNotificationLastSeen: async ({ apiVersion } = {}) => {
    try {
      const authHeader = await tokenService.getAuthHeader();

      if (!authHeader) {
        throw new Error("Authentication required. Please log in.");
      }

      const baseApiUrl = get("apiBaseUrl") || "/api";
      const queryParams = new URLSearchParams();

      if (apiVersion) {
        queryParams.append("api-version", apiVersion);
      }

      const queryString = queryParams.toString();
      const url = `${baseApiUrl}/accounts-management/notifications/last-seen${queryString ? `?${queryString}` : ""}`;

      const response = await fetch(url, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...authHeader,
        },
      });

      if (!response.ok) {
        const errorHandlers = {
          401: () =>
            new Error("Unauthorized access. Your session may have expired."),
          403: () =>
            new Error("Forbidden: Cannot update notification last seen"),
          404: () => new Error("User account not found"),
          500: async () => {
            const errorData = await response.json().catch(() => ({}));
            return new Error(
              errorData.error?.message || "Server error occurred",
            );
          },
        };

        const handler = errorHandlers[response.status];
        if (handler) {
          throw await handler();
        }
        throw new Error(`API call failed with status: ${response.status}`);
      }

      return await response.json();
    } catch (error) {
      console.warn("Error updating notification last seen:", error);
      throw error;
    }
  },

  // ========================================
  // UTILITY FUNCTIONS
  // ========================================

  /**
   * Calculate polling offset based on userId to distribute load
   * Uses deterministic hash function for consistent offset per user
   *
   * @param {string} userId - User ID to calculate offset from
   * @param {number} intervalMs - Poll interval in milliseconds (default: 10000)
   * @returns {number} Offset in milliseconds (0 to intervalMs-1)
   */
  calculatePollOffset: (userId, intervalMs = 10000) => {
    if (!userId) return 0;

    let hash = 0;
    for (let i = 0; i < userId.length; i++) {
      hash = (hash << 5) - hash + userId.charCodeAt(i);
      hash |= 0;
    }

    return Math.abs(hash) % intervalMs;
  },

  /**
   * Process notification response and merge with existing state
   * Returns updated state for the machine to store
   *
   * @param {Object} response - API response from getNotificationsSince
   * @param {Array<string>} existingCaseNumbers - Current array of case numbers
   * @param {Array<string>} submittingDraftIds - Array of draft IDs currently submitting
   * @param {number} maxCaseNumbers - Maximum number to keep (default: 50)
   * @returns {Object} Updated state { caseNumbers, latestPollCaseNumbers, latestCaseModifiedAt, submittingDraftIds, completedDrafts, failedDrafts, totalCount, hasMore, lastPollTime }
   */
  processNotificationResponse: (
    response,
    existingCaseNumbers = [],
    submittingDraftIds = [],
    maxCaseNumbers = 50,
  ) => {
    const newCaseNumbers = response.data?.cases?.caseNumbers || [];
    const totalCount = response.data?.cases?.totalCount || 0;
    const hasMore = response.data?.cases?.hasMore || false;
    const latestCaseModifiedAt =
      response.data?.cases?.latestCaseModifiedAt || null;
    const lastPollTime = response.meta?.timestamp || null;

    // Process draft notifications
    const submittedDrafts = response.data?.drafts?.submitted || [];
    const failedDrafts = response.data?.drafts?.failed || [];
    const allCompletedDrafts = [...submittedDrafts, ...failedDrafts];

    // Find which submitting drafts have completed
    const completedDraftIds = allCompletedDrafts
      .map((draft) => draft.draftId)
      .filter((draftId) => submittingDraftIds.includes(draftId));

    // Remove completed drafts from submittingDraftIds
    const remainingSubmittingDraftIds = submittingDraftIds.filter(
      (draftId) => !completedDraftIds.includes(draftId),
    );

    const trackedFailedDrafts = failedDrafts.filter((draft) =>
      submittingDraftIds.includes(draft.draftId),
    );

    if (newCaseNumbers.length > 0) {
      const combined = [...newCaseNumbers, ...existingCaseNumbers];
      const unique = Array.from(new Set(combined));
      const limited = unique.slice(0, maxCaseNumbers);

      return {
        caseNumbers: limited,
        latestPollCaseNumbers: newCaseNumbers,
        latestCaseModifiedAt,
        submittingDraftIds: remainingSubmittingDraftIds,
        completedDrafts: allCompletedDrafts,
        failedDrafts: trackedFailedDrafts,
        totalCount: limited.length,
        hasMore: hasMore || limited.length >= maxCaseNumbers,
        lastPollTime,
      };
    }

    return {
      caseNumbers: existingCaseNumbers,
      latestPollCaseNumbers: [],
      latestCaseModifiedAt,
      submittingDraftIds: remainingSubmittingDraftIds,
      completedDrafts: allCompletedDrafts,
      failedDrafts: trackedFailedDrafts,
      totalCount: existingCaseNumbers.length,
      hasMore: hasMore || existingCaseNumbers.length >= maxCaseNumbers,
      lastPollTime,
    };
  },

  /**
   * Format badge text based on count and hasMore flag
   *
   * @param {number} count - Notification count
   * @param {boolean} hasMore - Whether there are more than 50
   * @returns {string|null} Badge text or null if count is 0
   */
  formatBadgeText: (count, hasMore) => {
    if (count === 0) return null;
    if (hasMore) return "50+";
    return count.toString();
  },

  /**
   * Get popup data with "isNew" flags
   *
   * @param {Array<string>} caseNumbers - All case numbers
   * @param {Array<string>} latestPollCaseNumbers - Case numbers from latest poll
   * @returns {Array<Object>} Array of {caseNumber, isNew} objects
   */
  getPopupData: (caseNumbers, latestPollCaseNumbers) => {
    const latestSet = new Set(latestPollCaseNumbers);
    return caseNumbers.map((caseNumber) => ({
      caseNumber,
      isNew: latestSet.has(caseNumber),
    }));
  },

  // ========================================
  // LOCALSTORAGE HELPERS
  // ========================================

  /**
   * Get the last poll time from localStorage
   * @returns {string|null} ISO8601 timestamp or null if not found
   */
  getLastPollTime: () => {
    try {
      return localStorage.getItem("lastPollTime");
    } catch (error) {
      console.warn("Error reading lastPollTime from localStorage:", error);
      return null;
    }
  },

  /**
   * Set the last poll time in localStorage
   * @param {string} timestamp - ISO8601 timestamp
   */
  setLastPollTime: (timestamp) => {
    try {
      localStorage.setItem("lastPollTime", timestamp);
    } catch (error) {
      console.warn("Error saving lastPollTime to localStorage:", error);
    }
  },

  /**
   * Clear the stored last poll time
   */
  clearLastPollTime: () => {
    try {
      localStorage.removeItem("lastPollTime");
    } catch (error) {
      console.warn("Error clearing lastPollTime from localStorage:", error);
    }
  },

  /**
   * Get the notification last seen at time from localStorage
   * @returns {string|null} ISO8601 timestamp or null if not found
   */
  getNotificationLastSeenAt: () => {
    try {
      return localStorage.getItem("notificationLastSeenAt");
    } catch (error) {
      console.warn(
        "Error reading notificationLastSeenAt from localStorage:",
        error,
      );
      return null;
    }
  },

  /**
   * Set the notification last seen at time in localStorage
   * @param {string} timestamp - ISO8601 timestamp
   */
  setNotificationLastSeenAt: (timestamp) => {
    try {
      if (timestamp) {
        localStorage.setItem("notificationLastSeenAt", timestamp);
      }
    } catch (error) {
      console.warn(
        "Error saving notificationLastSeenAt to localStorage:",
        error,
      );
    }
  },

  /**
   * Clear the stored notification last seen at time
   */
  clearNotificationLastSeenAt: () => {
    try {
      localStorage.removeItem("notificationLastSeenAt");
    } catch (error) {
      console.warn(
        "Error clearing notificationLastSeenAt from localStorage:",
        error,
      );
    }
  },

  /**
   * Check if stored poll time is fresh (within interval)
   * @param {number} intervalMs - Interval in milliseconds (default: 10000)
   * @returns {boolean} True if poll time is fresh
   */
  isLastPollTimeFresh: (intervalMs = 10000) => {
    const lastPollTime = NotificationsService.getLastPollTime();
    if (!lastPollTime) return false;

    try {
      const lastPollDate = new Date(lastPollTime);
      const now = new Date();
      const timeDiff = now - lastPollDate;

      return timeDiff <= intervalMs;
    } catch (error) {
      console.warn("Error checking poll time freshness:", error);
      return false;
    }
  },

  /**
   * Get the notification filter preference from localStorage
   * @returns {string} Filter value: "all" or "requestedByMe" (default: "requestedByMe")
   */
  getNotificationFilter: () => {
    try {
      const filter = localStorage.getItem("notificationFilter");
      return filter || "requestedByMe";
    } catch (error) {
      console.warn(
        "Error reading notificationFilter from localStorage:",
        error,
      );
      return "requestedByMe";
    }
  },

  /**
   * Set the notification filter preference in localStorage
   * @param {string} filter - Filter value: "all" or "requestedByMe"
   */
  setNotificationFilter: (filter) => {
    try {
      localStorage.setItem("notificationFilter", filter);
    } catch (error) {
      console.warn("Error saving notificationFilter to localStorage:", error);
    }
  },

  /**
   * Check if requestedByMe should be true based on stored filter
   * @returns {boolean} True if filter is "requestedByMe"
   */
  shouldFilterByRequestedByMe: () => {
    const filter = NotificationsService.getNotificationFilter();
    return filter === "requestedByMe";
  },
};

export default NotificationsService;
