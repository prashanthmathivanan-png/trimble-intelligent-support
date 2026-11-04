import tokenService from "../TokenService/tokenService";
import { get } from "../../config/prod-config";
import { API_ROUTES } from "../../enums/apiRoutes";

// TODO: Replace with the confirmed product-name search endpoint once the
// product-management API contract is finalized. The path below is a placeholder
// that follows the existing product-management route convention.
const PRODUCT_SEARCH_PATH = "products/search/name";

/**
 * Service for product search operations used by the Problem section's
 * "Product Name" side-table search panel.
 */
export const ProductSearchService = {
  /**
   * Search products by name with server-side pagination and search.
   *
   * Mirrors the shape consumed by useSearchTableModal: a response with `data`
   * and `pagination` ({ total, hasNextPage, hasPreviousPage }).
   *
   * @param {Object} params - Query parameters
   * @param {string} params.filter - Name filter (search term)
   * @param {number} params.page - Page number (1-based)
   * @param {number} params.limit - Items per page
   * @returns {Promise<Object>} Response with `data` and `pagination`
   */
  searchProductsByName: async (params = {}) => {
    const authHeader = await tokenService.getAuthHeader();

    if (!authHeader) {
      throw new Error("Authentication required. Please log in.");
    }

    const queryParams = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null) {
        queryParams.append(key, value);
      }
    });

    const baseApiUrl = get("apiBaseUrl") || "/api";
    const url = `${baseApiUrl}/${API_ROUTES.PRODUCT_MANAGEMENT}/${PRODUCT_SEARCH_PATH}?${queryParams.toString()}`;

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
      } else if (response.status === 400 || response.status === 404) {
        throw new Error("No results found");
      } else if (response.status === 422) {
        const errorData = await response.json();
        throw {
          status: 422,
          message: errorData.error?.message || "Invalid request or no results found",
          code: errorData.error?.code,
          details: errorData.error?.details,
        };
      } else {
        throw new Error(`API call failed with status: ${response.status}`);
      }
    }

    return await response.json();
  },
};

export default ProductSearchService;
