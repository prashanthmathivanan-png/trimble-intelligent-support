import tokenService from "../TokenService/tokenService";
import { get } from "../../config/prod-config";
import { API_ROUTES } from "../../enums/apiRoutes";

export const CasesService = {
  /**
   * Build query parameters from the provided params object
   * @private
   */
  buildCaseQueryParams: (params = {}) => {
    const queryParams = new URLSearchParams();

    if (params.accountId) {
      queryParams.append("accountId", params.accountId);
    }

    if (params.filter) {
      queryParams.append("filter", params.filter);
    }

    if (params.statuses && Array.isArray(params.statuses)) {
      params.statuses.forEach((status) => {
        queryParams.append("statuses", status);
      });
    }

    if (params.requestTypes && Array.isArray(params.requestTypes)) {
      params.requestTypes.forEach((type) => {
        queryParams.append("requestTypes", type);
      });
    }

    if (params.requestedByMe !== undefined) {
      queryParams.append("requestedByMe", params.requestedByMe);
    }

    if (params.requestedByOthers !== undefined) {
      queryParams.append("requestedByOthers", params.requestedByOthers);
    }

    if (params.cursor) {
      queryParams.append("cursor", params.cursor);
    }

    if (params.direction) {
      queryParams.append("direction", params.direction);
    }

    const limit = params.limit || 50;
    queryParams.append("limit", limit.toString());

    if (params.sortKey) {
      queryParams.append("sortSubmittedByDesc", params.sortKey == "newest");
    }

    if (params.correlationId) {
      queryParams.append("correlationId", params.correlationId);
    }

    return queryParams;
  },

  /**
   * Handle error responses from the API
   * @private
   */
  handleCaseApiError: async (response) => {
    if (response.status === 401) {
      throw new Error("Unauthorized access. Your session may have expired.");
    }

    if (response.status === 404) {
      throw new Error("Cases not found");
    }

    if (response.status === 400) {
      const errorData = await response.json();
      throw {
        status: 400,
        message: errorData.error?.message || "Bad request",
        code: errorData.error?.code,
        details: errorData.error?.details,
      };
    }

    if (response.status === 500) {
      throw new Error("Server error occurred while fetching cases");
    }

    throw new Error(`API call failed with status: ${response.status}`);
  },

  /**
   * Get cases with cursor-based pagination and filtering
   *
   * @param {Object} params - Query parameters
   * @param {string} params.accountId - Optional account ID filter
   * @param {string} params.filter - Optional free-text search filter (searches subject, serial number, part number, product description)
   * @param {Array<string>} params.statuses - Optional list of case statuses to filter by
   * @param {Array<string>} params.requestTypes - Optional list of request/case types to filter by
   * @param {boolean} params.requestedByMe - Filter for cases requested by the current user
   * @param {boolean} params.requestedByOthers - Filter for cases requested by other users
   * @param {string} params.cursor - Cursor value for pagination
   * @param {string} params.direction - Pagination direction (next or previous)
   * @param {number} params.limit - Number of cases to return per page (default: 50)
   * @param {string} params.sortKey - Optional sort key for ordering results
   * @param {string} params.correlationId - Optional correlation ID for tracing
   * @returns {Promise<Object>} Cases list response with pagination metadata
   */
  getCases: async (params = {}) => {
    const authHeader = await tokenService.getAuthHeader();

    if (!authHeader) {
      throw new Error("Authentication required. Please log in.");
    }

    const queryParams = CasesService.buildCaseQueryParams(params);
    const baseApiUrl = get("apiBaseUrl") || "/api";
    const url = `${baseApiUrl}/${API_ROUTES.CASE_MANAGEMENT}/cases?${queryParams.toString()}`;

    const response = await fetch(url, {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
        ...authHeader,
      },
    });

    if (!response.ok) {
      await CasesService.handleCaseApiError(response);
    }

    const data = await response.json();

    return {
      cases: data.cases || data.data || data || [],
      pagination: {
        nextCursor: data.nextCursor || data.pagination?.nextCursor || null,
        prevCursor: data.previousCursor || data.pagination?.previousCursor || null,
        hasNext: data.hasNext ?? data.pagination?.hasNext ?? false,
        hasPrevious: data.hasPrevious ?? data.pagination?.hasPrevious ?? false,
        totalCount: data.totalCount ?? data.pagination?.totalCount ?? null,
      },
    };
  },

  /**
   * Get a specific case by case number
   *
   * @param {string} caseNumber - Case number to retrieve
   * @returns {Promise<Object>} Case detail response
   */
  getCaseById: async (caseNumber) => {
    const authHeader = await tokenService.getAuthHeader();

    if (!authHeader) {
      throw new Error("Authentication required. Please log in.");
    }

    if (!caseNumber) {
      throw new Error("caseNumber is required");
    }

    const baseApiUrl = get("apiBaseUrl") || "/api";
    const url = `${baseApiUrl}/${API_ROUTES.CASE_MANAGEMENT}/cases/${caseNumber}`;

    const response = await fetch(url, {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
        ...authHeader,
      },
    });

    if (!response.ok) {
      if (response.status === 401) {
        throw new Error("Unauthorized access. Your session may have expired.");
      } else if (response.status === 404) {
        throw new Error("Case not found");
      } else if (response.status === 403) {
        throw new Error("Forbidden. You don't have permission to access this case.");
      } else if (response.status === 400) {
        const errorData = await response.json();
        throw {
          status: 400,
          message: errorData.error?.message || "Bad request",
          code: errorData.error?.code,
        };
      } else {
        throw new Error(`API call failed with status: ${response.status}`);
      }
    }

    return await response.json();
  },

  /**
   * Get comments for a specific case with cursor-based pagination
   *
   * @param {string} caseNumber - Case number (e.g., "5001234567890ABCDE")
   * @param {Object} params - Query parameters
   * @param {string} params.cursor - Optional base64-encoded cursor for pagination
   * @param {string} params.direction - Pagination direction: "next" or "prev" (default: "next")
   * @param {number} params.limit - Maximum number of comments to return (default 50, max 100)
   * @param {boolean} params.sortCreatedAtDesc - Sort order for created_at timestamp (default: true = newest first)
   * @returns {Promise<Object>} Comments list response with pagination metadata
   */
  getCaseComments: async (caseNumber, params = {}) => {
    const authHeader = await tokenService.getAuthHeader();

    if (!authHeader) {
      throw new Error("Authentication required. Please log in.");
    }

    if (!caseNumber) {
      throw new Error("caseNumber is required");
    }

    const queryParams = new URLSearchParams();

    if (params.cursor) {
      queryParams.append("cursor", params.cursor);
    }

    if (params.direction) {
      queryParams.append("direction", params.direction);
    }

    const limit = params.limit || 50;
    queryParams.append("limit", limit.toString());

    if (params.sortCreatedAtDesc !== undefined) {
      queryParams.append("sortCreatedAtDesc", params.sortCreatedAtDesc);
    }

    const baseApiUrl = get("apiBaseUrl") || "/api";
    const url = `${baseApiUrl}/${API_ROUTES.CASE_MANAGEMENT}/cases/${caseNumber}/comments?${queryParams.toString()}`;

    const response = await fetch(url, {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
        ...authHeader,
      },
    });

    if (!response.ok) {
      if (response.status === 401) {
        throw new Error("Unauthorized access. Your session may have expired.");
      } else if (response.status === 404) {
        throw new Error("Case not found");
      } else if (response.status === 403) {
        throw new Error("Forbidden. You don't have permission to access this case.");
      } else if (response.status === 400) {
        const errorData = await response.json();
        throw {
          status: 400,
          message: errorData.error?.message || "Bad request",
          code: errorData.error?.code,
          details: errorData.error?.details,
        };
      } else if (response.status === 500) {
        throw new Error("Server error occurred while fetching comments");
      } else {
        throw new Error(`API call failed with status: ${response.status}`);
      }
    }

    const data = await response.json();

    return {
      comments: data.data || data.comments || [],
      pagination: {
        nextCursor: data.pagination?.nextCursor || data.nextCursor || null,
        prevCursor:
          data.pagination?.previousCursor ||
          data.pagination?.prevCursor ||
          data.previousCursor ||
          data.prevCursor ||
          null,
        hasNext: data.pagination?.hasNext ?? data.hasNext ?? false,
        hasPrevious: data.pagination?.hasPrevious ?? data.hasPrevious ?? false,
        totalCount: data.pagination?.totalCount ?? data.totalCount ?? null,
      },
    };
  },

  /**
   * Add a comment to an existing case
   *
   * @param {string} caseNumber - Salesforce Case Number
   * @param {Object} commentBody - Comment data
   * @param {string} commentBody.comment - The comment text
   * @returns {Promise<Object>} Add comment response (201 Created)
   */
  addCaseComment: async (caseNumber, commentBody) => {
    const authHeader = await tokenService.getAuthHeader();

    if (!authHeader) {
      throw new Error("Authentication required. Please log in.");
    }

    if (!caseNumber) {
      throw new Error("caseNumber is required");
    }

    if (!commentBody || typeof commentBody !== "object") {
      throw new Error("Comment body is required");
    }

    const rawCommentText = typeof commentBody.comment === "string" ? commentBody.comment : "";
    const trimmedCommentText = rawCommentText.trim();

    if (!trimmedCommentText) {
      throw new Error("Comment body text is required");
    }

    const requestBody = {
      comment: trimmedCommentText,
    };

    const baseApiUrl = get("apiBaseUrl") || "/api";
    const url = `${baseApiUrl}/${API_ROUTES.CASE_MANAGEMENT}/cases/${caseNumber}/comments`;

    const response = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...authHeader,
      },
      body: JSON.stringify(requestBody),
    });

    if (!response.ok) {
      if (response.status === 401) {
        throw new Error("Unauthorized access. Your session may have expired.");
      } else if (response.status === 403) {
        throw new Error("Forbidden. You don't have permission to add comments to this case.");
      } else if (response.status === 404) {
        throw new Error("Case not found");
      } else if (response.status === 400) {
        const errorData = await response.json();
        throw {
          status: 400,
          message: errorData.error?.message || "Bad request",
          code: errorData.error?.code,
          details: errorData.error?.details,
        };
      } else if (response.status === 500) {
        throw new Error("Server error occurred while adding comment");
      } else {
        throw new Error(`API call failed with status: ${response.status}`);
      }
    }

    return await response.json();
  },

  /**
   * Submit a draft as a case to Salesforce asynchronously
   *
   * @param {Object} params - Submit draft parameters
   * @param {string} params.draftId - Draft ID to submit
   * @param {string} params.accountId - Account ID (fchPartyId) for access validation
   * @returns {Promise<Object>} Submit draft response (202 Accepted)
   */
  submitDraft: async ({ draftId, accountId }) => {
    const authHeader = await tokenService.getAuthHeader();

    if (!authHeader) {
      throw new Error("Authentication required. Please log in.");
    }

    if (!draftId) {
      throw new Error("draftId is required");
    }

    if (!accountId) {
      throw new Error("accountId is required");
    }

    const queryParams = new URLSearchParams();
    queryParams.append("accountId", accountId);

    const baseApiUrl = get("apiBaseUrl") || "/api";
    const url = `${baseApiUrl}/${API_ROUTES.CASE_MANAGEMENT}/drafts/${draftId}/submit?${queryParams.toString()}`;

    const response = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...authHeader,
      },
    });

    if (!response.ok) {
      if (response.status === 401) {
        throw new Error("Unauthorized access. Your session may have expired.");
      } else if (response.status === 403) {
        const errorData = await response.json();
        throw {
          status: 403,
          message: errorData.error?.message || "Forbidden. Access validation failed.",
          code: errorData.error?.code,
        };
      } else if (response.status === 404) {
        throw new Error("Draft not found");
      } else if (response.status === 409) {
        const errorData = await response.json();
        throw {
          status: 409,
          message: errorData.error?.message || "Conflict. Draft may have already been submitted.",
          code: errorData.error?.code,
        };
      } else if (response.status === 400) {
        const errorData = await response.json();
        throw {
          status: 400,
          message: errorData.error?.message || "Bad request",
          code: errorData.error?.code,
          details: errorData.error?.details,
        };
      } else if (response.status === 500) {
        throw new Error("Server error occurred while submitting draft");
      } else {
        throw new Error(`API call failed with status: ${response.status}`);
      }
    }

    return await response.json();
  },

  /**
   * Handle errors for case reference numbers API call
   * @private
   */
  handleCaseReferenceError: async (response) => {
    const errorHandlers = {
      401: () => new Error("Unauthorized access. Your session may have expired."),
      404: () => new Error("Case reference numbers not found"),
      400: async () => {
        const errorData = await response.json();
        return {
          status: 400,
          message: errorData.error?.message || "Bad request",
          code: errorData.error?.code,
          details: errorData.error?.details,
        };
      },
      500: () => new Error("Server error occurred while fetching case reference numbers"),
    };

    const handler = errorHandlers[response.status];
    if (handler) {
      throw await handler();
    }
    throw new Error(`API call failed with status: ${response.status}`);
  },

  /**
   * Get case reference numbers with cursor-based pagination
   *
   * @param {Object} params - Query parameters
   * @param {string} params.accountId - Optional account ID filter
   * @param {string} params.caseType - Optional case type filter
   * @param {string} params.status - Optional status filter
   * @param {string} params.filter - Optional search filter
   * @param {string} params.fromDate - Optional date range start
   * @param {string} params.toDate - Optional date range end
   * @param {string} params.cursor - Cursor for pagination
   * @param {number} params.limit - Number of results per page
   * @param {number} params.page - Page number (for offset-based fallback)
   * @returns {Promise<Object>} Case references with pagination metadata
   */
  getCaseReferenceNumbers: async (params = {}) => {
    const authHeader = await tokenService.getAuthHeader();

    if (!authHeader) {
      throw new Error("Authentication required. Please log in.");
    }

    const queryParams = new URLSearchParams();

    if (params.accountId) queryParams.append("accountId", params.accountId);
    if (params.caseType) queryParams.append("caseType", params.caseType);
    if (params.status) queryParams.append("status", params.status);
    if (params.filter) queryParams.append("filter", params.filter);
    if (params.fromDate) queryParams.append("fromDate", params.fromDate);
    if (params.toDate) queryParams.append("toDate", params.toDate);
    if (params.cursor) queryParams.append("cursor", params.cursor);
    if (params.page) queryParams.append("page", params.page);

    const limit = params.limit || 25;
    queryParams.append("limit", limit.toString());

    const baseApiUrl = get("apiBaseUrl") || "/api";
    const url = `${baseApiUrl}/${API_ROUTES.CASE_MANAGEMENT}/cases/reference-numbers?${queryParams.toString()}`;

    const response = await fetch(url, {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
        ...authHeader,
      },
    });

    if (!response.ok) {
      await CasesService.handleCaseReferenceError(response);
    }

    const responseData = await response.json();

    return {
      data: responseData.cases || responseData.data || [],
      pagination: {
        total: responseData.pagination?.total || responseData.pagination?.totalCount || 0,
        hasNextPage:
          responseData.pagination?.hasNextPage ?? responseData.pagination?.hasNext ?? false,
        hasPreviousPage:
          responseData.pagination?.hasPreviousPage ?? responseData.pagination?.hasPrevious ?? false,
        nextCursor: responseData.pagination?.nextCursor || null,
        previousCursor: responseData.pagination?.previousCursor || null,
      },
    };
  },

  /**
   * Handle errors for the Support catalog API call
   * @private
   */
  handleSupportCatalogError: async (response) => {
    if (response.status === 401) {
      throw new Error("Unauthorized access. Your session may have expired.");
    }
    if (response.status === 403) {
      throw new Error("Forbidden. You don't have permission to access the Support catalog.");
    }
    if (response.status === 400) {
      const errorData = await response.json();
      throw {
        status: 400,
        message: errorData.error?.message || "Bad request",
        code: errorData.error?.code,
        details: errorData.error?.details,
      };
    }
    if (response.status === 500) {
      throw new Error("Server error occurred while fetching the Support catalog");
    }
    throw new Error(`API call failed with status: ${response.status}`);
  },

  /**
   * Get the Support catalog: a flat list of active industry/subset pairs
   * used as Channel (businessSector) and Business Area (coreApplication).
   *
   * @param {Object} [params]
   * @param {string} [params.apiVersion] - Optional API version query param
   * @returns {Promise<{ items: Array, meta: Object|null }>}
   */
  getSupportCatalog: async ({ apiVersion } = {}) => {
    const authHeader = await tokenService.getAuthHeader();

    if (!authHeader) {
      throw new Error("Authentication required. Please log in.");
    }

    const queryParams = new URLSearchParams();
    if (apiVersion) {
      queryParams.append("api-version", apiVersion);
    }

    const queryString = queryParams.toString();
    const baseApiUrl = get("apiBaseUrl") || "/api";
    const url = `${baseApiUrl}/${API_ROUTES.CASE_MANAGEMENT}/cases/support/catalog${
      queryString ? `?${queryString}` : ""
    }`;

    const response = await fetch(url, {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
        ...authHeader,
      },
    });

    if (!response.ok) {
      await CasesService.handleSupportCatalogError(response);
    }

    const responseData = await response.json();
    const items = responseData?.data?.items || responseData?.items || [];

    return {
      items,
      meta: responseData?.meta || null,
    };
  },
};

export default CasesService;
