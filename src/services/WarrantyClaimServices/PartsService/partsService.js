import tokenService from "../../TokenService/tokenService";
import { get } from "../../../config/prod-config";
import { API_ROUTES } from "../../../enums/apiRoutes";

/**
 * Cache for service parts data
 */
const partsCache = {
  productPartNumber: null,
  productModelName: null,
  pages: new Map(), // Map<pageKey, pageData>
  maxPages: 6, // Maximum number of pages to cache

  /**
   * Generate a cache key for a specific page request
   */
  getPageKey: (filter, page, limit) => {
    return `${filter || "all"}_${page}_${limit}`;
  },

  /**
   * Check if cache is valid for the given product part number
   */
  isValid: (productPartNumber) => {
    return partsCache.productPartNumber === productPartNumber;
  },

  /**
   * Get cached page data
   */
  getPage: (filter, page, limit) => {
    const key = partsCache.getPageKey(filter, page, limit);
    return partsCache.pages.get(key);
  },

  /**
   * Store page data in cache
   */
  setPage: (filter, page, limit, data) => {
    const key = partsCache.getPageKey(filter, page, limit);

    // If we've reached max pages, remove the oldest entry
    if (partsCache.pages.size >= partsCache.maxPages) {
      const firstKey = partsCache.pages.keys().next().value;
      partsCache.pages.delete(firstKey);
    }

    partsCache.pages.set(key, data);
  },

  /**
   * Clear all cache data
   */
  clear: () => {
    partsCache.productPartNumber = null;
    partsCache.productModelName = null;
    partsCache.pages.clear();
  },

  /**
   * Initialize cache for a new product part number
   */
  initialize: (productPartNumber, productModelName) => {
    partsCache.productPartNumber = productPartNumber;
    partsCache.productModelName = productModelName;
  },
};

/**
 * Service for parts management operations
 */
export const PartsService = {
  /**
   * Build query parameters for parts search
   * @private
   */
  buildPartsQueryParams: (params, effectivePartNumber, partsCache) => {
    const { productModelName, filter, cursor, direction, page, limit } = params;
    const queryParams = new URLSearchParams();

    if (partsCache.productModelName && partsCache.isValid(effectivePartNumber)) {
      queryParams.append("productModelName", partsCache.productModelName);
    } else if (effectivePartNumber) {
      queryParams.append("partNumber", effectivePartNumber);
    } else if (productModelName) {
      queryParams.append("productModelName", productModelName);
    }

    if (filter) {
      queryParams.append("filter", filter);
    }

    if (cursor) {
      queryParams.append("cursor", cursor);
      if (direction) {
        queryParams.append("direction", direction);
      }
    } else if (page) {
      queryParams.append("page", page);
    }

    if (limit) {
      queryParams.append("limit", limit);
    }

    return queryParams;
  },

  /**
   * Handle API error responses for parts search
   * @private
   */
  handlePartsApiError: async (response) => {
    const statusHandlers = {
      400: async () => {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData?.error?.message || "Bad request - invalid parameters");
      },
      401: () => {
        throw new Error("Unauthorized access. Your session may have expired.");
      },
      404: () => {
        throw new Error(`No service parts found for the provided product information.`);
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
  },

  /**
   * Check and return cached data if available and valid
   * @private
   */
  checkPartsCache: (effectivePartNumber, filter, page, limit, partsCache) => {
    if (effectivePartNumber && !partsCache.isValid(effectivePartNumber)) {
      partsCache.clear();
    }

    const cachedData = partsCache.getPage(filter, page, limit);
    if (cachedData && partsCache.isValid(effectivePartNumber)) {
      return cachedData;
    }
    return null;
  },

  /**
   * Get service parts for a product with pagination and filtering
   *
   * API Endpoint: GET /{PRODUCT_MANAGEMENT}/service-parts
   *
   * @param {Object} params - Query parameters
   * @param {string} params.partNumber - Product part number (will be resolved to productModelName via Salesforce)
   * @param {string} params.productModelName - Product model name for direct database query (e.g., "360 Prism")
   * @param {string} params.filter - Optional text filter for service part number or description
   * @param {string} params.cursor - Base64-encoded cursor for pagination
   * @param {string} params.direction - Navigation direction ('next' or 'prev')
   * @param {number} params.page - Page number (1-based, alternative to cursor)
   * @param {number} params.limit - Items per page (max 100, default 25)
   * @returns {Promise<Object>} Response with data array, pagination info, and productModelName
   */
  searchParts: async (params) => {
    const {
      partNumber,
      productPartNumber,
      productModelName,
      filter = "",
      page = 1,
      limit = 12,
    } = params;

    const effectivePartNumber = partNumber || productPartNumber;

    const cachedData = PartsService.checkPartsCache(
      effectivePartNumber,
      filter,
      page,
      limit,
      partsCache
    );
    if (cachedData) {
      return cachedData;
    }

    if (!effectivePartNumber && !productModelName) {
      throw new Error(
        "Either part number or product model name is required to fetch service parts. Please complete Product Information section first."
      );
    }

    const authHeader = await tokenService.getAuthHeader();
    if (!authHeader) {
      throw new Error("Authentication required. Please log in.");
    }

    const queryParams = PartsService.buildPartsQueryParams(params, effectivePartNumber, partsCache);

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
      await PartsService.handlePartsApiError(response);
    }

    const responseData = await response.json();

    if (
      effectivePartNumber &&
      !partsCache.isValid(effectivePartNumber) &&
      responseData.productModelName
    ) {
      partsCache.initialize(effectivePartNumber, responseData.productModelName);
    }

    partsCache.setPage(filter, page, limit, responseData);

    return responseData;
  },

  /**
   * Clear the parts cache
   * Useful when you want to force a fresh fetch or when switching contexts
   */
  clearCache: () => {
    partsCache.clear();
  },

  /**
   * Get current cache status (for debugging)
   */
  getCacheStatus: () => {
    return {
      productPartNumber: partsCache.productPartNumber,
      productModelName: partsCache.productModelName,
      cachedPages: Array.from(partsCache.pages.keys()),
      cacheSize: partsCache.pages.size,
      maxPages: partsCache.maxPages,
    };
  },
};

export default PartsService;
