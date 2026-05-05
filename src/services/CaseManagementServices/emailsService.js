import tokenService from "../TokenService/tokenService";
import { get } from "../../config/prod-config";

export const EmailsService = {
  /**
   * Get unique email threads for a case with cursor-based pagination
   *
   * @param {string} caseNumber - Case number to retrieve email threads for
   * @param {Object} params - Query parameters
   * @param {string} params.filter - Optional case-insensitive partial match across fromName, fromAddress, and subject
   * @param {string} params.cursor - Optional base64-encoded cursor for pagination
   * @param {string} params.direction - Pagination direction: "next" or "prev" (default: "next")
   * @param {number} params.limit - Maximum number of threads to return (default 25, max 100)
   * @returns {Promise<Object>} Email threads list response with pagination metadata
   */
  getCaseEmailThreads: async (caseNumber, params = {}) => {
    try {
      const authHeader = await tokenService.getAuthHeader();

      if (!authHeader) {
        throw new Error("Authentication required. Please log in.");
      }

      if (!caseNumber) {
        throw new Error("caseNumber is required");
      }

      const queryParams = new URLSearchParams();

      if (params.filter) {
        queryParams.append("filter", params.filter);
      }

      if (params.cursor) {
        queryParams.append("cursor", params.cursor);
      }

      if (params.direction) {
        queryParams.append("direction", params.direction);
      }

      const limit = params.limit || 25;
      queryParams.append("limit", limit.toString());

      const baseApiUrl = get("apiBaseUrl") || "/api";
      const encodedCaseNumber = encodeURIComponent(caseNumber);
      const url = `${baseApiUrl}/cases/${encodedCaseNumber}/emails/threads?${queryParams.toString()}`;

      const response = await fetch(url, {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
          ...authHeader,
        },
      });

      if (!response.ok) {
        if (response.status === 401) {
          throw new Error(
            "Unauthorized access. Your session may have expired.",
          );
        } else if (response.status === 404) {
          throw new Error("Case or email threads not found");
        } else if (response.status === 403) {
          throw new Error(
            "Forbidden. You don't have permission to access this case.",
          );
        } else if (response.status === 400) {
          const errorData = await response.json();
          const error = new Error(errorData.error?.message || "Bad request");
          error.status = 400;
          error.code = errorData.error?.code;
          error.details = errorData.error?.details;
          throw error;
        } else if (response.status === 500) {
          throw new Error("Server error occurred while fetching email threads");
        } else {
          throw new Error(`API call failed with status: ${response.status}`);
        }
      }

      const data = await response.json();

      return {
        threads: data.data || data.threads || [],
        pagination: {
          nextCursor: data.pagination?.nextCursor || data.nextCursor || null,
          prevCursor:
            data.pagination?.previousCursor ||
            data.pagination?.prevCursor ||
            data.previousCursor ||
            data.prevCursor ||
            null,
          hasNext: data.pagination?.hasNext ?? data.hasNext ?? false,
          hasPrevious:
            data.pagination?.hasPrevious ?? data.hasPrevious ?? false,
          totalCount: data.pagination?.totalCount ?? data.totalCount ?? null,
        },
      };
    } catch (error) {
      throw error;
    }
  },

  /**
   * Get threaded email replies for a specific case thread
   *
   * @param {string} caseNumber - Case number
   * @param {string} threadKey - Thread key (coalesced thread identifier)
   * @param {Object} params - Query parameters
   * @param {string} params.cursor - Optional base64-encoded cursor for pagination
   * @param {string} params.direction - Pagination direction: "next" or "prev" (default: "next")
   * @param {number} params.limit - Maximum number of emails to return (default 5, max 10)
   * @returns {Promise<Object>} Thread reply emails list response with pagination metadata
   */
  getCaseEmailThreadReplies: async (caseNumber, threadKey, params = {}) => {
    try {
      const authHeader = await tokenService.getAuthHeader();

      if (!authHeader) {
        throw new Error("Authentication required. Please log in.");
      }

      if (!caseNumber) {
        throw new Error("caseNumber is required");
      }

      if (!threadKey) {
        throw new Error("threadKey is required");
      }

      const queryParams = new URLSearchParams();

      if (params.cursor) {
        queryParams.append("cursor", params.cursor);
      }

      if (params.direction) {
        queryParams.append("direction", params.direction);
      }

      const limit = params.limit || 5;
      queryParams.append("limit", limit.toString());

      const baseApiUrl = get("apiBaseUrl") || "/api";
      const encodedCaseNumber = encodeURIComponent(caseNumber);
      const encodedThreadKey = encodeURIComponent(threadKey);
      const url = `${baseApiUrl}/cases/${encodedCaseNumber}/emails/thread-replies/${encodedThreadKey}?${queryParams.toString()}`;

      const response = await fetch(url, {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
          ...authHeader,
        },
      });

      if (!response.ok) {
        if (response.status === 401) {
          throw new Error(
            "Unauthorized access. Your session may have expired.",
          );
        } else if (response.status === 404) {
          throw new Error("Thread not found");
        } else if (response.status === 403) {
          throw new Error(
            "Forbidden. You don't have permission to access this case.",
          );
        } else if (response.status === 400) {
          const errorData = await response.json();
          const error = new Error(errorData.error?.message || "Bad request");
          error.status = 400;
          error.code = errorData.error?.code;
          error.details = errorData.error?.details;
          throw error;
        } else if (response.status === 500) {
          throw new Error(
            "Server error occurred while fetching thread replies",
          );
        } else {
          throw new Error(`API call failed with status: ${response.status}`);
        }
      }

      const data = await response.json();

      return {
        replies: data.data || data.replies || [],
        pagination: {
          nextCursor: data.pagination?.nextCursor || data.nextCursor || null,
          prevCursor:
            data.pagination?.previousCursor ||
            data.pagination?.prevCursor ||
            data.previousCursor ||
            data.prevCursor ||
            null,
          hasNext: data.pagination?.hasNext ?? data.hasNext ?? false,
          hasPrevious:
            data.pagination?.hasPrevious ?? data.hasPrevious ?? false,
          totalCount: data.pagination?.totalCount ?? data.totalCount ?? null,
        },
      };
    } catch (error) {
      throw error;
    }
  },
};

export default EmailsService;
