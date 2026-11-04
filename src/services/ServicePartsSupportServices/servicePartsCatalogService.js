import tokenService from "../TokenService/tokenService";
import { get } from "../../config/prod-config";
import { API_ROUTES } from "../../enums/apiRoutes";

const SPS_WORKFLOW_TYPE = "Service Part Support";
const DEFAULT_LIMIT = 25;
const MIN_LIMIT = 1;
const MAX_LIMIT = 100;

const clampLimit = (limit) => {
  const parsed = Number(limit);
  if (!Number.isFinite(parsed)) return DEFAULT_LIMIT;
  return Math.min(MAX_LIMIT, Math.max(MIN_LIMIT, Math.trunc(parsed)));
};

const handleCatalogApiError = async (response) => {
  const statusHandlers = {
    400: async () => {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData?.error?.message || "Bad request - invalid parameters");
    },
    401: () => {
      throw new Error("Unauthorized access. Your session may have expired.");
    },
    404: () => {
      throw new Error("No service parts found for the provided search.");
    },
    429: () => {
      throw new Error("Rate limit exceeded. Please try again later.");
    },
    500: () => {
      throw new Error("Internal server error. Please try again later.");
    },
  };

  const handler = statusHandlers[response.status];
  if (handler) {
    await handler();
  } else {
    throw new Error(`API call failed with status: ${response.status}`);
  }
};

/**
 * Service Parts Support catalog search.
 * Contract: GET /{PRODUCT_MANAGEMENT}/service-parts
 * Required: workflowType=Service Part Support
 * Optional: filter, page, cursor, direction, limit (1..100, default 25)
 * Do not send: partNumber, productModelName
 */
export const ServicePartsCatalogService = {
  /**
   * @param {Object} params
   * @param {string} [params.filter]
   * @param {number} [params.page]
   * @param {string} [params.cursor]
   * @param {"next"|"prev"} [params.direction=next]
   * @param {number} [params.limit=25]
   * @returns {Promise<Object>}
   */
  searchCatalogParts: async (params = {}) => {
    const { filter = "", page, cursor, direction = "next", limit = DEFAULT_LIMIT } = params;

    const authHeader = await tokenService.getAuthHeader();
    if (!authHeader) {
      throw new Error("Authentication required. Please log in.");
    }

    const queryParams = new URLSearchParams();
    queryParams.append("workflowType", SPS_WORKFLOW_TYPE);

    if (filter) {
      queryParams.append("filter", filter);
    }
    if (page != null && page !== "") {
      queryParams.append("page", String(page));
    }
    if (cursor) {
      queryParams.append("cursor", cursor);
      queryParams.append("direction", direction === "prev" ? "prev" : "next");
    }
    queryParams.append("limit", String(clampLimit(limit)));

    const baseApiUrl = get("apiBaseUrl") || "/api";
    const url = `${baseApiUrl}/${API_ROUTES.PRODUCT_MANAGEMENT}/service-parts?${queryParams.toString()}`;

    const response = await fetch(url, {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
        ...authHeader,
      },
    });

    if (!response.ok) {
      await handleCatalogApiError(response);
    }

    return response.json();
  },
};

export default ServicePartsCatalogService;
