import tokenService from "../TokenService/tokenService";
import { get } from "../../config/prod-config";
import { API_ROUTES } from "../../enums/apiRoutes";
import { CASE_TYPES } from "../../enums/caseTypes";

const pendingRequests = new Map();

const ATLAS_STATUS_BY_CASE_TYPE = {
  [CASE_TYPES.DEALER_WARRANTY_CLAIM]: "closed",
  [CASE_TYPES.SERVICE_SUPPORT]: "open",
  [CASE_TYPES.ADMINISTRATIVE_ASSISTANCE]: "open",
  [CASE_TYPES.REPAIR_ASSISTANCE]: "open",
};

/**
 * Fetches Atlas case numbers for a product based on serial number, part number, and date range
 *
 * @param {string} serialNumber - Product serial number
 * @param {string} partNumber - Product part number
 * @param {string} dateFrom - Start date for repair case search in format "YYYY-MM-DD"
 * @param {string} dateTo - End date for repair case search in format "YYYY-MM-DD"
 * @param {string} filter - Optional text filter for case number search
 * @param {number} limit - Optional items per page (default 25, max 100)
 * @param {number} page - Optional page number (default 1)
 * @param {string} caseType - Optional case type. Dealer Warranty Claim sends status closed.
 *   Service support case types send status open.
 * @returns {Promise} - Promise that resolves with Atlas case numbers in the following format:
 * {
 *   data: [
 *     {
 *       caseNumber: string,
 *       caseType: string,
 *       status: string,
 *       createdDate: string,
 *       closedDate: string,
 *       description: string
 *     }
 *   ],
 *   pagination: {
 *     total: number,
 *     currentPage: number,
 *     totalPages: number,
 *     nextCursor: string,
 *     prevCursor: string,
 *     hasNext: boolean,
 *     hasPrev: boolean
 *   },
 *   meta: {
 *     version: string,
 *     timestamp: string,
 *     requestId: string,
 *     correlationId: string,
 *     processingTime: string
 *   }
 * }
 */
export const getAtlasCases = async (
  serialNumber,
  partNumber,
  dateFrom,
  dateTo,
  filter = "",
  limit = 80,
  page = 1,
  caseType = ""
) => {
  const requestKey = `${serialNumber}-${partNumber}-${dateFrom}-${dateTo}-${filter}-${limit}-${page}-${caseType}`;

  if (pendingRequests.has(requestKey)) {
    return pendingRequests.get(requestKey);
  }
  const requestPromise = (async () => {
    try {
      // Get authorization header
      const authHeader = await tokenService.getAuthHeader();

      if (!authHeader) {
        throw new Error("Authentication required. Please log in.");
      }

      // Build the query parameters
      const queryParams = new URLSearchParams();

      queryParams.append("serialNumber", serialNumber);
      queryParams.append("partNumber", partNumber);
      queryParams.append("dateFrom", dateFrom);
      queryParams.append("dateTo", dateTo);

      if (filter) {
        queryParams.append("filter", filter);
      }

      const atlasStatus = ATLAS_STATUS_BY_CASE_TYPE[caseType];
      if (atlasStatus) {
        queryParams.append("status", atlasStatus);
      }

      queryParams.append("limit", limit);
      queryParams.append("page", page);

      // Get the base API URL from configuration
      const baseApiUrl = get("apiBaseUrl");

      // Construct the URL
      const url = `${baseApiUrl}/${API_ROUTES.PRODUCT_MANAGEMENT}/atlas-cases?${queryParams.toString()}`;

      // Make the API call with authentication token
      const response = await fetch(url, {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
          ...authHeader,
        },
      });

      // Check if the response is successful
      if (!response.ok) {
        // Handle specific error codes
        if (response.status === 401) {
          throw new Error("Unauthorized access. Your session may have expired.");
        } else if (response.status === 404) {
          throw new Error("Atlas case numbers not found.");
        } else {
          throw new Error(`API call failed with status: ${response.status}`);
        }
      }

      // Parse the response data
      const responseData = await response.json();

      // Validate the response structure matches our expected model
      if (!responseData.data || !responseData.meta) {
        throw new Error("API response does not match expected model structure");
      }

      return responseData;
    } finally {
      pendingRequests.delete(requestKey);
    }
  })();

  pendingRequests.set(requestKey, requestPromise);
  return requestPromise;
};
