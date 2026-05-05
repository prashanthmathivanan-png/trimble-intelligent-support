import tokenService from "../../TokenService/tokenService";
import { get } from "../../../config/prod-config";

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
   * Get service parts for a product with pagination and filtering
   *
   * API Endpoint: GET /products/service-parts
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
    try {
      const {
        partNumber,
        productPartNumber,
        productModelName,
        filter = "",
        cursor,
        direction,
        page = 1,
        limit = 12,
      } = params;

      const effectivePartNumber = partNumber || productPartNumber;

      if (effectivePartNumber && !partsCache.isValid(effectivePartNumber)) {
        partsCache.clear();
      }

      const cachedData = partsCache.getPage(filter, page, limit);
      if (cachedData && partsCache.isValid(effectivePartNumber)) {
        return cachedData;
      }

      if (!effectivePartNumber && !productModelName) {
        throw new Error(
          "Either part number or product model name is required to fetch service parts. Please complete Product Information section first.",
        );
      }

      const authHeader = await tokenService.getAuthHeader();

      if (!authHeader) {
        throw new Error("Authentication required. Please log in.");
      }

      const queryParams = new URLSearchParams();

      if (
        partsCache.productModelName &&
        partsCache.isValid(effectivePartNumber)
      ) {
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

      const baseApiUrl = get("apiBaseUrl") || "/api";
      const url = `${baseApiUrl}/products/service-parts?${queryParams.toString()}`;

      const response = await fetch(url, {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
          ...authHeader,
        },
      });

      if (!response.ok) {
        if (response.status === 400) {
          const errorData = await response.json().catch(() => ({}));
          throw new Error(
            errorData?.error?.message || "Bad request - invalid parameters",
          );
        } else if (response.status === 401) {
          throw new Error(
            "Unauthorized access. Your session may have expired.",
          );
        } else if (response.status === 404) {
          throw new Error(
            `No service parts found for the provided product information.`,
          );
        } else if (response.status === 429) {
          throw new Error("Rate limit exceeded. Please try again later.");
        } else if (response.status === 500) {
          throw new Error("Internal server error. Please try again later.");
        } else {
          throw new Error(`API call failed with status: ${response.status}`);
        }
      }

      const responseData = await response.json();

      if (
        effectivePartNumber &&
        !partsCache.isValid(effectivePartNumber) &&
        responseData.productModelName
      ) {
        partsCache.initialize(
          effectivePartNumber,
          responseData.productModelName,
        );
      }

      partsCache.setPage(filter, page, limit, responseData);

      return responseData;
    } catch (error) {
      console.warn("Error fetching service parts:", error);
      throw error;
    }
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
