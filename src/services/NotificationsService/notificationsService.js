/**
 * NotificationsService - Pure API Service
 *
 * This service handles ONLY API calls and utility functions.
 * State management is handled by NotificationProvider (React Context).
 */

import tokenService from "../TokenService/tokenService";
import { get } from "../../config/prod-config";
import { API_ROUTES } from "../../enums/apiRoutes";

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
    const authHeader = await tokenService.getAuthHeader();

    if (!authHeader) {
      throw new Error("Authentication required. Please log in.");
    }

    if (!since) {
      throw new Error("since parameter is required");
    }

    const baseApiUrl = get("apiBaseUrl") || "/api";
    const queryParams = new URLSearchParams();

    const fifteenDaysAgo = new Date(Date.now() - 15 * 24 * 60 * 60 * 1000);
    const fifteenDaysAgoWithBuffer = new Date(fifteenDaysAgo.getTime() + 5000);
    const sinceDate = new Date(since);
    if (sinceDate < fifteenDaysAgo) {
      since = fifteenDaysAgoWithBuffer.toISOString();
    }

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

    const url = `${baseApiUrl}/${API_ROUTES.CASE_MANAGEMENT}/cases/notifications-since?${queryParams.toString()}`;

    const response = await fetch(url, {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
        ...authHeader,
      },
    });

    if (!response.ok) {
      const errorHandlers = {
        401: () => new Error("Unauthorized access. Your session may have expired."),
        403: () => new Error("Forbidden: Access to notifications not allowed"),
        400: async () => {
          const errorData = await response.json().catch(() => ({}));
          return new Error(
            errorData.error?.message ||
              "Bad request. The 'since' parameter must be within the last 15 days."
          );
        },
        500: async () => {
          const errorData = await response.json().catch(() => ({}));
          return new Error(errorData.error?.message || "Server error occurred");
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
    const url = `${baseApiUrl}/${API_ROUTES.ACCOUNT_MANAGEMENT}/notifications/last-seen${queryString ? `?${queryString}` : ""}`;

    const response = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...authHeader,
      },
    });

    if (!response.ok) {
      const errorHandlers = {
        401: () => new Error("Unauthorized access. Your session may have expired."),
        403: () => new Error("Forbidden: Cannot update notification last seen"),
        404: () => new Error("User account not found"),
        500: async () => {
          const errorData = await response.json().catch(() => ({}));
          return new Error(errorData.error?.message || "Server error occurred");
        },
      };

      const handler = errorHandlers[response.status];
      if (handler) {
        throw await handler();
      }
      throw new Error(`API call failed with status: ${response.status}`);
    }

    return await response.json();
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
    maxCaseNumbers = 50
  ) => {
    const newCaseNumbers = response.data?.cases?.caseNumbers || [];
    const hasMore = response.data?.cases?.hasMore || false;
    const latestCaseModifiedAt = response.data?.cases?.latestCaseModifiedAt || null;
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
      (draftId) => !completedDraftIds.includes(draftId)
    );

    const trackedFailedDrafts = failedDrafts.filter((draft) =>
      submittingDraftIds.includes(draft.draftId)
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
   * Marks all notifications that weren't present when user last closed popup as "New"
   *
   * @param {Array<string>} caseNumbers - All case numbers to display
   * @returns {Array<Object>} Array of {caseNumber, isNew} objects
   */
  getPopupData: (caseNumbers) => {
    // Get the cases that were present when user last closed the popup
    const lastSeenCases = NotificationsService.getLastSeenCaseNumbers();
    const lastSeenSet = new Set(lastSeenCases);

    // Any case NOT in the last seen list is considered "new"
    return caseNumbers.map((caseNumber) => ({
      caseNumber,
      isNew: !lastSeenSet.has(caseNumber),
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
    } catch {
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
    } catch {
      // Ignore localStorage errors
    }
  },

  /**
   * Clear the stored last poll time
   */
  clearLastPollTime: () => {
    try {
      localStorage.removeItem("lastPollTime");
    } catch {
      // Ignore localStorage errors
    }
  },

  /**
   * Get the notification last seen at time from localStorage
   * @returns {string|null} ISO8601 timestamp or null if not found
   */
  getNotificationLastSeenAt: () => {
    try {
      return localStorage.getItem("notificationLastSeenAt");
    } catch {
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
    } catch {
      // Ignore localStorage errors
    }
  },

  /**
   * Clear the stored notification last seen at time
   */
  clearNotificationLastSeenAt: () => {
    try {
      localStorage.removeItem("notificationLastSeenAt");
    } catch {
      // Ignore localStorage errors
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
    } catch {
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
    } catch {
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
    } catch {
      // Ignore localStorage errors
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

  // ========================================
  // CASE LIST MANAGEMENT (Browser Session Persistence)
  // ========================================

  /**
   * Get stored case list from localStorage
   * Case list persists across popup open/close and page refreshes
   * @returns {Array<string>} Array of case numbers
   */
  getStoredCaseList: () => {
    try {
      const stored = localStorage.getItem("notificationCaseList");
      return stored ? JSON.parse(stored) : [];
    } catch {
      return [];
    }
  },

  /**
   * Merge new case numbers with stored list
   * - Removes duplicates
   * - Moves existing cases to the top (most recent first)
   * - Limits to maxCount (default: 50)
   *
   * @param {Array<string>} newCaseNumbers - New cases from API
   * @param {number} maxCount - Maximum to keep (default: 50)
   * @returns {Array<string>} Merged and deduplicated array
   */
  mergeCaseList: (newCaseNumbers, maxCount = 50) => {
    const stored = NotificationsService.getStoredCaseList();

    // Remove duplicates from new cases
    const uniqueNew = Array.from(new Set(newCaseNumbers));

    // Remove any existing occurrences of new cases from stored list
    const filtered = stored.filter((caseNum) => !uniqueNew.includes(caseNum));

    // Put new cases at the top (most recent first)
    const merged = [...uniqueNew, ...filtered];

    // Limit to maxCount
    const limited = merged.slice(0, maxCount);

    return limited;
  },

  /**
   * Save case list to localStorage
   * @param {Array<string>} caseNumbers - Case numbers to store
   */
  saveCaseList: (caseNumbers) => {
    try {
      localStorage.setItem("notificationCaseList", JSON.stringify(caseNumbers));
    } catch {
      // Ignore localStorage errors
    }
  },

  /**
   * Clear case list from localStorage
   * Called when filter changes to start fresh
   */
  clearCaseList: () => {
    try {
      localStorage.removeItem("notificationCaseList");
    } catch {
      // Ignore localStorage errors
    }
  },

  // ========================================
  // BROWSER SESSION MANAGEMENT
  // ========================================

  /**
   * Get browser session start time (from accounts-and-roles API)
   * This represents the last notification seen time when the browser session started
   * Only the first tab (leader) calls the API to get this
   * @returns {string|null} ISO8601 timestamp or null
   */
  getBrowserSessionStartTime: () => {
    try {
      return localStorage.getItem("browserSessionStartTime");
    } catch {
      return null;
    }
  },

  /**
   * Set browser session start time
   * Called by the leader tab after fetching from accounts-and-roles
   * @param {string} timestamp - ISO8601 timestamp
   */
  setBrowserSessionStartTime: (timestamp) => {
    try {
      if (timestamp) {
        localStorage.setItem("browserSessionStartTime", timestamp);
      }
    } catch {
      // Ignore localStorage errors
    }
  },

  /**
   * Clear browser session start time (on browser close)
   * Called when the last tab is closing
   */
  clearBrowserSessionStartTime: () => {
    try {
      localStorage.removeItem("browserSessionStartTime");
    } catch {
      // Ignore localStorage errors
    }
  },

  /**
   * Wall-clock time when the user opened the app for this browser session.
   * Distinct from browserSessionStartTime (notification last-seen baseline).
   * Used to gate dashboard resolve of submitted drafts after notification polls.
   * @returns {string|null} ISO8601 timestamp or null
   */
  getAppOpenedAt: () => {
    try {
      return localStorage.getItem("sep_app_opened_at");
    } catch {
      return null;
    }
  },

  /**
   * Set app opened-at timestamp for this browser session
   * @param {string} timestamp - ISO8601 timestamp
   */
  setAppOpenedAt: (timestamp) => {
    try {
      if (timestamp) {
        localStorage.setItem("sep_app_opened_at", timestamp);
      }
    } catch {
      // Ignore localStorage errors
    }
  },

  /**
   * Clear app opened-at timestamp
   */
  clearAppOpenedAt: () => {
    try {
      localStorage.removeItem("sep_app_opened_at");
    } catch {
      // Ignore localStorage errors
    }
  },

  /**
   * Clear all browser session data
   * Called when the last tab closes (browser session ends)
   */
  clearBrowserSessionData: () => {
    NotificationsService.clearBrowserSessionStartTime();
    NotificationsService.clearAppOpenedAt();
    NotificationsService.clearCaseList();
    NotificationsService.clearLastPollTime();
    NotificationsService.clearTotalCount();
    NotificationsService.clearLatestPollCaseNumbers();
    NotificationsService.clearLastSeenCaseNumbers();
  },

  /**
   * Get total count from localStorage
   * @returns {number} Total count (default: 0)
   */
  getTotalCount: () => {
    try {
      const count = localStorage.getItem("notificationTotalCount");
      if (!count) {
        return 0;
      }
      const parsedCount = parseInt(count, 10);
      return Number.isFinite(parsedCount) ? parsedCount : 0;
    } catch {
      return 0;
    }
  },

  /**
   * Set total count in localStorage
   * @param {number} count - Total count value
   */
  setTotalCount: (count) => {
    try {
      localStorage.setItem("notificationTotalCount", String(count));
    } catch {
      // Ignore localStorage errors
    }
  },

  /**
   * Clear total count from localStorage
   */
  clearTotalCount: () => {
    try {
      localStorage.removeItem("notificationTotalCount");
    } catch {
      // Ignore localStorage errors
    }
  },

  /**
   * Get latest poll case numbers from localStorage
   * These are the cases that should show as "New" in the popup
   * @returns {Array<string>} Array of case numbers
   */
  getLatestPollCaseNumbers: () => {
    try {
      const stored = localStorage.getItem("latestPollCaseNumbers");
      if (!stored) {
        return [];
      }
      const parsed = JSON.parse(stored);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  },

  /**
   * Set latest poll case numbers in localStorage
   * @param {Array<string>} caseNumbers - Array of case numbers
   */
  setLatestPollCaseNumbers: (caseNumbers) => {
    try {
      localStorage.setItem("latestPollCaseNumbers", JSON.stringify(caseNumbers));
    } catch {
      // Ignore localStorage errors
    }
  },

  /**
   * Clear latest poll case numbers from localStorage
   */
  clearLatestPollCaseNumbers: () => {
    try {
      localStorage.removeItem("latestPollCaseNumbers");
    } catch {
      // Ignore localStorage errors
    }
  },

  /**
   * Get last seen case numbers (cases that were present when user last closed popup)
   * Used to determine which cases should show as "New"
   * @returns {Array<string>} Array of case numbers
   */
  getLastSeenCaseNumbers: () => {
    try {
      const stored = localStorage.getItem("lastSeenCaseNumbers");
      if (!stored) {
        return [];
      }
      const parsed = JSON.parse(stored);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  },

  /**
   * Set last seen case numbers (called when user closes notification popup)
   * @param {Array<string>} caseNumbers - Array of case numbers
   */
  setLastSeenCaseNumbers: (caseNumbers) => {
    try {
      localStorage.setItem("lastSeenCaseNumbers", JSON.stringify(caseNumbers));
    } catch {
      // Ignore localStorage errors
    }
  },

  /**
   * Clear last seen case numbers from localStorage
   */
  clearLastSeenCaseNumbers: () => {
    try {
      localStorage.removeItem("lastSeenCaseNumbers");
    } catch {
      // Ignore localStorage errors
    }
  },

  /**
   * Clear notification filter from localStorage
   */
  clearNotificationFilter: () => {
    try {
      localStorage.removeItem("notificationFilter");
    } catch {
      // Ignore localStorage errors
    }
  },
};

export default NotificationsService;
