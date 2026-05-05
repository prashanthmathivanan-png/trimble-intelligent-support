import tokenService from "../TokenService/tokenService";
import { get } from "../../config/prod-config";
import {
  mapFormDataToDraftRequest,
  mapDraftResponseToFormData,
} from "../DataMappers/draftDataMapper";

/**
 * Service for managing case drafts (WarrantyClaim, RMARepair, ServiceRequest)
 */
export const DraftsService = {
  /**
   * Create a new draft case
   *
   * @param {Object} params - Draft creation parameters
   * @param {string} params.caseType - Type of case (WarrantyClaim, RMARepair, ServiceRequest)
   * @param {Object} params.draftData - Draft data to save (formData structure)
   * @returns {Promise<Object>} Created draft response
   */
  createDraft: async ({ caseType, draftData }) => {
    try {
      const authHeader = await tokenService.getAuthHeader();

      if (!authHeader) {
        throw new Error("Authentication required. Please log in.");
      }

      if (!caseType) {
        throw new Error("caseType is required");
      }

      if (
        !["Dealer Warranty Claim", "RMARepair", "ServiceRequest"].includes(
          caseType,
        )
      ) {
        throw new Error(
          "Invalid caseType. Must be one of: Dealer Warranty Claim, RMARepair, ServiceRequest",
        );
      }

      const mappedData = mapFormDataToDraftRequest(draftData, caseType);
      const queryParams = new URLSearchParams({ caseType });
      const baseApiUrl = get("apiBaseUrl") || "/api";
      const url = `${baseApiUrl}/cases/drafts?${queryParams.toString()}`;

      const response = await fetch(url, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...authHeader,
        },
        body: JSON.stringify(mappedData),
      });

      if (!response.ok) {
        if (response.status === 401) {
          throw new Error(
            "Unauthorized access. Your session may have expired.",
          );
        } else if (response.status === 403) {
          const errorData = await response.json();
          throw {
            status: 403,
            message:
              errorData.error?.message ||
              "Draft limit exceeded (max 10 per user)",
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
        } else {
          throw new Error(`API call failed with status: ${response.status}`);
        }
      }

      return await response.json();
    } catch (error) {
      console.warn("Error creating draft:", error);
      throw error;
    }
  },

  /**
   * Get all drafts for authenticated user with optional filtering
   *
   * @param {Object} params - Query parameters
   * @param {string} params.filter - Generic filter value (searches across multiple fields)
   * @param {string} params.requestType - Filter by case type (WarrantyClaim, RMARepair, ServiceRequest)
   * @returns {Promise<Object>} List of drafts with metadata
   */
  getUserDrafts: async (params = {}) => {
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

      const baseApiUrl = get("apiBaseUrl") || "/api";
      const url = `${baseApiUrl}/cases/drafts?${queryParams.toString()}`;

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
        } else {
          throw new Error(`API call failed with status: ${response.status}`);
        }
      }

      return await response.json();
    } catch (error) {
      console.warn("Error fetching user drafts:", error);
      throw error;
    }
  },

  /**
   * Get a specific draft by ID
   *
   * @param {string} draftId - Draft ID to retrieve
   * @returns {Promise<Object>} Draft detail response
   */
  getDraftById: async (draftId) => {
    try {
      const authHeader = await tokenService.getAuthHeader();

      if (!authHeader) {
        throw new Error("Authentication required. Please log in.");
      }

      if (!draftId) {
        throw new Error("draftId is required");
      }

      const baseApiUrl = get("apiBaseUrl") || "/api";
      const url = `${baseApiUrl}/cases/drafts/${draftId}`;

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
          throw new Error("Draft not found");
        } else if (response.status === 403) {
          throw new Error(
            "Forbidden. You don't have permission to access this draft.",
          );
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

      const resp = await response.json();
      return resp;
    } catch (error) {
      console.warn("Error fetching draft by ID:", error);
      throw error;
    }
  },

  /**
   * Update an existing draft case
   *
   * @param {Object} params - Draft update parameters
   * @param {string} params.draftId - Draft ID to update
   * @param {string} params.caseType - Type of case (WarrantyClaim, RMARepair, ServiceRequest)
   * @param {Object} params.draftData - Updated draft data (formData structure)
   * @returns {Promise<void>} No content on success (204)
   */
  updateDraft: async ({ draftId, caseType, draftData }) => {
    try {
      const authHeader = await tokenService.getAuthHeader();

      if (!authHeader) {
        throw new Error("Authentication required. Please log in.");
      }

      if (!draftId) {
        throw new Error("draftId is required");
      }

      if (!caseType) {
        throw new Error("caseType is required");
      }

      if (
        !["Dealer Warranty Claim", "RMARepair", "ServiceRequest"].includes(
          caseType,
        )
      ) {
        throw new Error(
          "Invalid caseType. Must be one of: WarrantyClaim, RMARepair, ServiceRequest",
        );
      }

      const mappedData = mapFormDataToDraftRequest(draftData, caseType);
      const queryParams = new URLSearchParams({ caseType });
      const baseApiUrl = get("apiBaseUrl") || "/api";
      const url = `${baseApiUrl}/cases/drafts/${draftId}?${queryParams.toString()}`;

      const response = await fetch(url, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          ...authHeader,
        },
        body: JSON.stringify(mappedData),
      });

      if (!response.ok) {
        if (response.status === 401) {
          throw new Error(
            "Unauthorized access. Your session may have expired.",
          );
        } else if (response.status === 404) {
          throw new Error("Draft not found");
        } else if (response.status === 403) {
          throw new Error(
            "Forbidden. You don't have permission to update this draft.",
          );
        } else if (response.status === 400) {
          const errorData = await response.json();
          throw {
            status: 400,
            message: errorData.error?.message || "Bad request",
            code: errorData.error?.code,
            details: errorData.error?.details,
          };
        } else {
          throw new Error(`API call failed with status: ${response.status}`);
        }
      }

      return;
    } catch (error) {
      console.warn("Error updating draft:", error);
      throw error;
    }
  },

  /**
   * Delete a draft case
   *
   * @param {string} draftId - Draft ID to delete
   * @returns {Promise<void>} No content on success (204)
   */
  deleteDraft: async (draftId) => {
    try {
      const authHeader = await tokenService.getAuthHeader();

      if (!authHeader) {
        throw new Error("Authentication required. Please log in.");
      }

      if (!draftId) {
        throw new Error("draftId is required");
      }

      const baseApiUrl = get("apiBaseUrl") || "/api";
      const url = `${baseApiUrl}/cases/drafts/${draftId}`;

      const response = await fetch(url, {
        method: "DELETE",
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
          throw new Error("Draft not found");
        } else if (response.status === 403) {
          throw new Error(
            "Forbidden. You don't have permission to delete this draft.",
          );
        } else if (response.status === 409) {
          const errorData = await response.json();
          throw {
            status: 409,
            message: errorData.error?.message || "Conflict",
            code: errorData.error?.code,
          };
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

      return;
    } catch (error) {
      console.warn("Error deleting draft:", error);
      throw error;
    }
  },
};

export default DraftsService;
