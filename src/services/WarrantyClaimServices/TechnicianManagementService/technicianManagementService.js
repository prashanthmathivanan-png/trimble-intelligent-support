import tokenService from "../../TokenService/tokenService";
import { get } from "../../../config/prod-config";
import { getUserAccountId } from "../../../utils/PermissionUtils/perm-utils";

/**
 * Service for technician management related operations
 */
export const TechnicianManagementService = {
  /**
   * Get distributor partners with server-side pagination and search
   *
   * @param {Object} params - Query parameters
   * @param {string} params.nameFilter - Required name filter (min 2 characters)
   * @param {number} params.page - Page number (1-based)
   * @param {number} params.limit - Items per page
   * @param {string} params.cursor - Cursor for pagination (alternative to page)
   * @param {string} params.direction - Cursor navigation direction ('next' or 'prev')
   * @returns {Promise<Object>} Response with data, pagination, and meta information
   */
  getDistributorPartners: async (params) => {
    try {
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

      const baseApiUrl = get("apiAccountManagementUrl") || "/api";
      const url = `${baseApiUrl}/accounts-management/distribution-partners?${queryParams.toString()}`;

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
        } else if (response.status === 422) {
          const errorData = await response.json();
          throw {
            status: 422,
            message:
              errorData.error?.message || "Invalid request or no results found",
            code: errorData.error?.code,
            details: errorData.error?.details,
          };
        } else {
          throw new Error(`API call failed with status: ${response.status}`);
        }
      }

      return await response.json();
    } catch (error) {
      console.warn("Error fetching distributor partners:", error);
      throw error;
    }
  },

  /**
   * Get contacts with server-side pagination and search
   *
   * @param {Object} params - Query parameters
   * @param {string} params.nameFilter - Required name filter (min 2 characters, searches first + last name)
   * @param {number} params.page - Page number (1-based)
   * @param {number} params.limit - Items per page (max 100, default 25)
   * @param {string} params.cursor - Cursor for pagination (alternative to page)
   * @param {string} params.direction - Cursor navigation direction ('next' or 'prev')
   * @returns {Promise<Object>} Response with data, pagination, and meta information
   */
  getContacts: async (params) => {
    try {
      const authHeader = await tokenService.getAuthHeader();

      if (!authHeader) {
        throw new Error("Authentication required. Please log in.");
      }

      const accountId = params.accountId || getUserAccountId();
      if (!accountId) {
        throw new Error("Account ID not found");
      }

      const queryParams = new URLSearchParams();
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined && value !== null && key !== "accountId") {
          queryParams.append(key, value);
        }
      });

      const baseApiUrl = get("apiAccountManagementUrl");
      const url = `${baseApiUrl}/accounts-management/${accountId}/contacts?${queryParams.toString()}`;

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
        } else if (response.status === 422) {
          const errorData = await response.json();
          throw {
            status: 422,
            message:
              errorData.error?.message ||
              "Invalid request or no contacts found",
            code: errorData.error?.code,
            details: errorData.error?.details,
          };
        } else {
          throw new Error(`API call failed with status: ${response.status}`);
        }
      }

      return await response.json();
    } catch (error) {
      console.warn("Error fetching contacts:", error);
      throw error;
    }
  },

  /**
   * Search technicians by name with pagination
   *
   * @param {Object} params - Query parameters
   * @param {string} params.nameFilter - Required name filter (min 2 characters)
   * @param {string} params.partNumber - Part number to determine qualified technicians (first call)
   * @param {string} params.productModelName - Product Model name (subsequent calls)
   * @param {number} params.page - Page number (1-based)
   * @param {number} params.limit - Items per page
   * @param {string} params.cursor - Cursor for pagination (alternative to page)
   * @param {string} params.direction - Cursor navigation direction ('next' or 'prev')
   * @returns {Promise<Object>} Response with data, productModelName, pagination, and meta information
   */
  getTechniciansByName: async (params) => {
    try {
      if (!params.nameFilter) {
        throw new Error("Field cannot be empty");
      }

      const authHeader = await tokenService.getAuthHeader();

      if (!authHeader) {
        throw new Error("Authentication required. Please log in.");
      }

      const accountId = params.accountId || getUserAccountId();
      if (!accountId) {
        throw new Error("Account ID not found");
      }

      const queryParams = new URLSearchParams();
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined && value !== null && key !== "accountId") {
          queryParams.append(key, value);
        }
      });

      const baseApiUrl = get("apiAccountManagementUrl") || "/api";
      const url = `${baseApiUrl}/accounts-management/${accountId}/technicians/search/name?${queryParams.toString()}`;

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
        } else if (response.status === 422) {
          const errorData = await response.json();
          throw {
            status: 422,
            message:
              errorData.error?.message ||
              "Invalid request or no technicians found",
            code: errorData.error?.code,
            details: errorData.error?.details,
          };
        } else {
          throw new Error(`API call failed with status: ${response.status}`);
        }
      }

      return await response.json();
    } catch (error) {
      console.warn("Error searching technicians by name:", error);
      throw error;
    }
  },

  /**
   * Search technicians by email with pagination
   *
   * @param {Object} params - Query parameters
   * @param {string} params.emailFilter - Required email filter (min 3 characters)
   * @param {string} params.partNumber - Part number to determine qualified technicians (first call)
   * @param {string} params.productModelName - Product Model name (subsequent calls)
   * @param {number} params.page - Page number (1-based)
   * @param {number} params.limit - Items per page
   * @param {string} params.cursor - Cursor for pagination (alternative to page)
   * @param {string} params.direction - Cursor navigation direction ('next' or 'prev')
   * @returns {Promise<Object>} Response with data, productModelName, pagination, and meta information
   */
  getTechniciansByEmail: async (params) => {
    try {
      if (!params.emailFilter) {
        throw new Error("Field cannot be empty");
      }

      const authHeader = await tokenService.getAuthHeader();

      if (!authHeader) {
        throw new Error("Authentication required. Please log in.");
      }

      const accountId = params.accountId || getUserAccountId();
      if (!accountId) {
        throw new Error("Account ID not found");
      }

      const queryParams = new URLSearchParams();
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined && value !== null && key !== "accountId") {
          queryParams.append(key, value);
        }
      });

      const baseApiUrl = get("apiAccountManagementUrl") || "/api";
      const url = `${baseApiUrl}/accounts-management/${accountId}/technicians/search/email?${queryParams.toString()}`;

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
        } else if (response.status === 422) {
          const errorData = await response.json();
          throw {
            status: 422,
            message:
              errorData.error?.message ||
              "Invalid request or no technicians found",
            code: errorData.error?.code,
            details: errorData.error?.details,
          };
        } else {
          throw new Error(`API call failed with status: ${response.status}`);
        }
      }

      return await response.json();
    } catch (error) {
      console.warn("Error searching technicians by email:", error);
      throw error;
    }
  },
};

export default TechnicianManagementService;
