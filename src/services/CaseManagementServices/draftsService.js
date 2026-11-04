import tokenService from "../TokenService/tokenService";
import { get } from "../../config/prod-config";
import { API_ROUTES } from "../../enums/apiRoutes";
import { getDraftRequestMapper } from "../DataMappers/resolver";
import {
  CASE_TYPES,
  VALID_API_CASE_TYPES,
  getCaseTypeConfig,
  getCaseTypeByApiValue,
} from "../../enums/caseTypes";

const getApiErrorMessage = (errorData, fallbackMessage) => {
  const detailMessages = Array.isArray(errorData?.error?.details)
    ? errorData.error.details.map((detail) => detail?.message).filter(Boolean)
    : [];

  if (detailMessages.length > 0) {
    return detailMessages.join(" ");
  }

  return errorData?.error?.message || fallbackMessage;
};

const SERVICE_SUPPORT_API_VALUE =
  getCaseTypeConfig(CASE_TYPES.ADMINISTRATIVE_ASSISTANCE)?.apiValue || "Service Support Case";

const resolveDraftTypeMeta = (caseType, recordType) => {
  const configByCaseType = getCaseTypeConfig(caseType);
  const configByApiValue = getCaseTypeByApiValue(caseType);
  const config = configByCaseType || configByApiValue;

  const apiCaseType = config?.apiValue || caseType;
  const effectiveRecordType = recordType || config?.recordType;

  return { apiCaseType, effectiveRecordType };
};

/**
 * Service for managing case drafts (case types derived from registry)
 */
export const DraftsService = {
  /**
   * Create a new draft case
   *
   * @param {Object} params - Draft creation parameters
   * @param {string} params.caseType - Type of case (Dealer Warranty Claim, RMARepair, ServiceRequest)
   * @param {Object} params.draftData - Draft data to save (formData structure)
   * @returns {Promise<Object>} Created draft response
   */
  createDraft: async ({ caseType, draftData, recordType }) => {
    const authHeader = await tokenService.getAuthHeader();

    if (!authHeader) {
      throw new Error("Authentication required. Please log in.");
    }

    if (!caseType) {
      throw new Error("caseType is required");
    }

    const { apiCaseType, effectiveRecordType } = resolveDraftTypeMeta(caseType, recordType);

    if (!VALID_API_CASE_TYPES.includes(apiCaseType)) {
      throw new Error(`Invalid caseType. Must be one of: ${VALID_API_CASE_TYPES.join(", ")}`);
    }
    if (apiCaseType === SERVICE_SUPPORT_API_VALUE && !effectiveRecordType) {
      throw new Error("recordType is required for Service Support Case drafts");
    }

    const mapper = getDraftRequestMapper(apiCaseType, effectiveRecordType);
    const mappedData = mapper(draftData, apiCaseType, {
      recordType: effectiveRecordType,
    });
    const queryParams = new URLSearchParams({ caseType: apiCaseType });
    const baseApiUrl = get("apiBaseUrl") || "/api";
    const url = `${baseApiUrl}/${API_ROUTES.CASE_MANAGEMENT}/drafts?${queryParams.toString()}`;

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
        throw new Error("Unauthorized access. Your session may have expired.");
      } else if (response.status === 403) {
        const errorData = await response.json();
        throw {
          status: 403,
          message: errorData.error?.message || "Draft limit exceeded (max 10 per user)",
          code: errorData.error?.code,
        };
      } else if (response.status === 400) {
        const errorData = await response.json();
        throw {
          status: 400,
          message: getApiErrorMessage(errorData, "Bad request"),
          code: errorData.error?.code,
          details: errorData.error?.details,
        };
      } else {
        throw new Error(`API call failed with status: ${response.status}`);
      }
    }

    return await response.json();
  },

  /**
   * Get all drafts for authenticated user with optional filtering
   *
   * @param {Object} params - Query parameters
   * @param {string} params.filter - Generic filter value (searches across multiple fields)
   * @param {string} params.requestType - Filter by case type (registry apiValue)
   * @returns {Promise<Object>} List of drafts with metadata
   */
  getUserDrafts: async (params = {}) => {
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
    const url = `${baseApiUrl}/${API_ROUTES.CASE_MANAGEMENT}/drafts?${queryParams.toString()}`;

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
      } else {
        throw new Error(`API call failed with status: ${response.status}`);
      }
    }

    return await response.json();
  },

  /**
   * Get a specific draft by ID
   *
   * @param {string} draftId - Draft ID to retrieve
   * @returns {Promise<Object>} Draft detail response
   */
  getDraftById: async (draftId) => {
    const authHeader = await tokenService.getAuthHeader();

    if (!authHeader) {
      throw new Error("Authentication required. Please log in.");
    }

    if (!draftId) {
      throw new Error("draftId is required");
    }

    const baseApiUrl = get("apiBaseUrl") || "/api";
    const url = `${baseApiUrl}/${API_ROUTES.CASE_MANAGEMENT}/drafts/${draftId}`;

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
        throw new Error("Draft not found");
      } else if (response.status === 403) {
        throw new Error("Forbidden. You don't have permission to access this draft.");
      } else if (response.status === 400) {
        const errorData = await response.json();
        throw {
          status: 400,
          message: getApiErrorMessage(errorData, "Bad request"),
          code: errorData.error?.code,
        };
      } else {
        throw new Error(`API call failed with status: ${response.status}`);
      }
    }

    const resp = await response.json();
    return resp;
  },

  /**
   * Update an existing draft case
   *
   * @param {Object} params - Draft update parameters
   * @param {string} params.draftId - Draft ID to update
   * @param {string} params.caseType - Type of case (Dealer Warranty Claim, RMARepair, ServiceRequest)
   * @param {Object} params.draftData - Updated draft data (formData structure)
   * @returns {Promise<void>} No content on success (204)
   */
  updateDraft: async ({ draftId, caseType, draftData, recordType }) => {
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

    const { apiCaseType, effectiveRecordType } = resolveDraftTypeMeta(caseType, recordType);

    if (!VALID_API_CASE_TYPES.includes(apiCaseType)) {
      throw new Error(`Invalid caseType. Must be one of: ${VALID_API_CASE_TYPES.join(", ")}`);
    }
    if (apiCaseType === SERVICE_SUPPORT_API_VALUE && !effectiveRecordType) {
      throw new Error("recordType is required for Service Support Case drafts");
    }

    const mapper = getDraftRequestMapper(apiCaseType, effectiveRecordType);
    const mappedData = mapper(draftData, apiCaseType, {
      recordType: effectiveRecordType,
    });
    const queryParams = new URLSearchParams({ caseType: apiCaseType });
    const baseApiUrl = get("apiBaseUrl") || "/api";
    const url = `${baseApiUrl}/${API_ROUTES.CASE_MANAGEMENT}/drafts/${draftId}?${queryParams.toString()}`;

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
        throw new Error("Unauthorized access. Your session may have expired.");
      } else if (response.status === 404) {
        throw new Error("Draft not found");
      } else if (response.status === 403) {
        throw new Error("Forbidden. You don't have permission to update this draft.");
      } else if (response.status === 400) {
        const errorData = await response.json();
        throw {
          status: 400,
          message: getApiErrorMessage(errorData, "Bad request"),
          code: errorData.error?.code,
          details: errorData.error?.details,
        };
      } else {
        throw new Error(`API call failed with status: ${response.status}`);
      }
    }

    return;
  },

  /**
   * Delete a draft case
   *
   * @param {string} draftId - Draft ID to delete
   * @returns {Promise<void>} No content on success (204)
   */
  deleteDraft: async (draftId) => {
    const authHeader = await tokenService.getAuthHeader();

    if (!authHeader) {
      throw new Error("Authentication required. Please log in.");
    }

    if (!draftId) {
      throw new Error("draftId is required");
    }

    const baseApiUrl = get("apiBaseUrl") || "/api";
    const url = `${baseApiUrl}/${API_ROUTES.CASE_MANAGEMENT}/drafts/${draftId}`;

    const response = await fetch(url, {
      method: "DELETE",
      headers: {
        "Content-Type": "application/json",
        ...authHeader,
      },
    });

    if (!response.ok) {
      if (response.status === 401) {
        throw new Error("Unauthorized access. Your session may have expired.");
      } else if (response.status === 404) {
        throw new Error("Draft not found");
      } else if (response.status === 403) {
        throw new Error("Forbidden. You don't have permission to delete this draft.");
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
          message: getApiErrorMessage(errorData, "Bad request"),
          code: errorData.error?.code,
        };
      } else {
        throw new Error(`API call failed with status: ${response.status}`);
      }
    }

    return;
  },
};

export default DraftsService;
