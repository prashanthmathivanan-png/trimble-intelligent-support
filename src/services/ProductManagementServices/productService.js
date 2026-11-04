import tokenService from "../TokenService/tokenService";
import { get } from "../../config/prod-config";
import { API_ROUTES } from "../../enums/apiRoutes";
import {
  getProductDetailsCaseType,
  getServicePartWorkflowType,
  isRmaCaseType,
  isSupportCaseType,
} from "../../enums/caseTypes";

const pendingRequests = new Map();
const RMA_WORKFLOW_TYPE = "Return Material Authorization";

/**
 * Fetches product details based on serial number, part number, and case type.
 *
 * RMA case types (`RMA Repair` / `RMA Replacement`) are routed to Product Details v2
 * with `workflowType=Return Material Authorization`, which returns the eligible
 * `caseTypes`/`requestReasons` matrix.
 * All other case types keep the existing v1.1 behavior unchanged.
 *
 * @param {string} serialNumber - Product serial number (optional for non-serializable products)
 * @param {string} partNumber - Product part number
 * @param {string} caseType - Case type (warranty, rma, repair)
 */
export const getProductDetails = async (serialNumber, partNumber, caseType) => {
  const isRma = isRmaCaseType(caseType);
  const isSupport = isSupportCaseType(caseType);
  const requestKey = `${serialNumber || ""}-${partNumber}-${caseType}-${isRma || isSupport ? "v2" : "v1"}`;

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

      // Add part number for all case types
      queryParams.append("partNumber", partNumber.trim());

      // Add serial number if provided
      if (serialNumber) {
        queryParams.append("serialNumber", serialNumber.trim());
      }

      // Configure API version and workflow type for v2 endpoints
      if (isRma || isSupport) {
        queryParams.append("api-version", "2.0");
        queryParams.append("workflowType", isRma ? RMA_WORKFLOW_TYPE : "Support");
      } else {
        // Legacy v1.1 behavior - add case type
        queryParams.append("caseType", getProductDetailsCaseType(caseType));
      }

      // Get the base API URL from configuration
      const baseApiUrl = get("apiBaseUrl");

      // Construct the URL
      const url = `${baseApiUrl}/${API_ROUTES.PRODUCT_MANAGEMENT}/details?${queryParams.toString()}`;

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
        // Try to parse error response body
        let errorData;
        try {
          errorData = await response.json();
        } catch {
          errorData = null;
        }

        // Handle specific error codes
        if (response.status === 401) {
          throw new Error("Unauthorized access. Your session may have expired.");
        } else if (response.status === 404) {
          const error = new Error("Product details not found.");
          error.statusCode = 404;
          throw error;
        } else if (response.status === 400) {
          const errorMessage = errorData?.error?.message || "Bad request";
          const error = new Error(errorMessage);
          error.statusCode = 400;
          error.errorData = errorData;
          throw error;
        } else {
          const error = new Error(`API call failed with status: ${response.status}`);
          error.statusCode = response.status;
          throw error;
        }
      }

      // Parse the response data
      const responseData = await response.json();

      // Validate the response structure matches our expected model
      if (!responseData.meta) {
        throw new Error("API response does not match expected model structure");
      }

      if (!responseData.data) {
        const error = new Error("Product details not found.");
        error.statusCode = 404;
        throw error;
      }

      return responseData;
    } finally {
      pendingRequests.delete(requestKey);
    }
  })();

  pendingRequests.set(requestKey, requestPromise);
  return requestPromise;
};

/**
 * Fetches warranty details for a product at a specific date.
 *
 * @param {string} serialNumber - Product serial number
 * @param {string} partNumber - Product part number
 * @param {string} dateReceived - Date to evaluate warranty against (YYYY-MM-DD format)
 * @returns {Promise<Object>} - Warranty details response
 */
export const getWarrantyDetails = async (serialNumber, partNumber, dateReceived) => {
  const requestKey = `warranty-${serialNumber || ""}-${partNumber}-${dateReceived}`;

  if (pendingRequests.has(requestKey)) {
    return pendingRequests.get(requestKey);
  }

  const requestPromise = (async () => {
    try {
      const authHeader = await tokenService.getAuthHeader();

      if (!authHeader) {
        throw new Error("Authentication required. Please log in.");
      }

      const queryParams = new URLSearchParams();

      if (serialNumber) {
        queryParams.append("serialNumber", serialNumber);
      }

      queryParams.append("partNumber", partNumber);
      queryParams.append("date", dateReceived);

      const baseApiUrl = get("apiBaseUrl");
      const url = `${baseApiUrl}/${API_ROUTES.PRODUCT_MANAGEMENT}/warranty?${queryParams.toString()}`;

      const response = await fetch(url, {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
          ...authHeader,
        },
      });

      if (!response.ok) {
        let errorData;
        try {
          errorData = await response.json();
        } catch {
          errorData = null;
        }

        if (response.status === 401) {
          throw new Error("Unauthorized access. Your session may have expired.");
        } else if (response.status === 404) {
          throw new Error("Warranty details not found.");
        } else if (response.status === 400) {
          const errorMessage = errorData?.error?.message || "Bad request";
          const error = new Error(errorMessage);
          error.statusCode = 400;
          error.errorData = errorData;
          throw error;
        } else {
          throw new Error(`API call failed with status: ${response.status}`);
        }
      }

      const responseData = await response.json();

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

/**
 * Fetches service part details by service part name.
 *
 * The optional `caseType` determines API version and workflow routing:
 * - Omitted or non-v2 case types (e.g. "Dealer Warranty Claim") → v1.1 legacy URL
 * - RMA case types ("RMA Repair", "RMA Replacement") → v2 with workflowType=RMA
 * - Service Support subflows ("Administrative Assistance", "Repair Assistance")
 *   → v2 with workflowType resolved from CASE_TYPE_CONFIG via getServicePartWorkflowType
 *
 * @param {string} servicePartName - Service part number or name to look up
 * @param {string} [caseType] - Canonical case type string for v2 workflow routing.
 *   Pass a value from CASE_TYPES (e.g. CASE_TYPES.REPAIR_ASSISTANCE) or an
 *   equivalent apiValue/recordType string. Do not pass an options object.
 * @returns {Promise<Object>} Service part details response
 */
export const getServicePartDetails = async (servicePartName, caseType) => {
  const isRma = isRmaCaseType(caseType);

  // caseType drives v2 routing: RMA → RMA workflow; Service Support subflows → registry workflow.
  const workflowType = isRma ? RMA_WORKFLOW_TYPE : getServicePartWorkflowType(caseType);

  const requestKey = workflowType
    ? `service-part-${servicePartName}-${workflowType}-v2`
    : `service-part-${servicePartName}`;

  if (pendingRequests.has(requestKey)) {
    return pendingRequests.get(requestKey);
  }

  const requestPromise = (async () => {
    try {
      const authHeader = await tokenService.getAuthHeader();

      if (!authHeader) {
        throw new Error("Authentication required. Please log in.");
      }

      const queryParams = new URLSearchParams();
      queryParams.append("servicePartName", servicePartName);

      if (workflowType) {
        queryParams.append("api-version", "2.0");
        queryParams.append("workflowType", workflowType);
      }

      const baseApiUrl = get("apiBaseUrl");
      const url = `${baseApiUrl}/${API_ROUTES.PRODUCT_MANAGEMENT}/service-parts/details?${queryParams.toString()}`;

      const response = await fetch(url, {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
          ...authHeader,
        },
      });

      if (!response.ok) {
        let errorData;
        try {
          errorData = await response.json();
        } catch {
          errorData = null;
        }

        if (response.status === 401) {
          throw new Error("Unauthorized access. Your session may have expired.");
        } else if (response.status === 404) {
          throw new Error("Service part not found.");
        } else if (response.status === 400) {
          const errorMessage = errorData?.error?.message || "Bad request";
          const error = new Error(errorMessage);
          error.statusCode = 400;
          error.errorData = errorData;
          throw error;
        } else if (response.status === 429) {
          throw new Error("Too many requests. Please try again later.");
        } else {
          throw new Error(`API call failed with status: ${response.status}`);
        }
      }

      const responseData = await response.json();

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

/**
 * Safe service-parts lookup for Service Support fallback flows.
 * Returns service part data or null. Bad-request errors are rethrown so the
 * calling lookup flow can display the backend validation message.
 * Only attempts lookup when caseType resolves to a Service Support v2 workflow.
 *
 * @param {string} servicePartName - Part or service part number to look up
 * @param {string} caseType - Service Support subflow case type
 * @returns {Promise<Object|null>} Service part data or null
 */
export const tryGetServicePartDetails = async (servicePartName, caseType) => {
  if (!servicePartName || !getServicePartWorkflowType(caseType)) {
    return null;
  }

  try {
    const response = await getServicePartDetails(servicePartName, caseType);
    return response?.data ?? null;
  } catch (error) {
    if (error.statusCode === 400) {
      throw error;
    }
    return null;
  }
};

/**
 * Validates that a product part number is associated with a given service part
 *
 * @param {string} servicePartName - Service part name to look up
 * @param {string} productPartNumber - Product part number to validate
 * @returns {Promise<Object>} - Part validation response with part details
 */
export const validatePartNumberByServicePart = async (servicePartName, productPartNumber) => {
  const requestKey = `validate-${servicePartName}-${productPartNumber}`;

  if (pendingRequests.has(requestKey)) {
    return pendingRequests.get(requestKey);
  }

  const requestPromise = (async () => {
    try {
      const authHeader = await tokenService.getAuthHeader();

      if (!authHeader) {
        throw new Error("Authentication required. Please log in.");
      }

      const queryParams = new URLSearchParams();
      queryParams.append("servicePartName", servicePartName);
      queryParams.append("productPartNumber", productPartNumber);

      const baseApiUrl = get("apiBaseUrl");
      const url = `${baseApiUrl}/${API_ROUTES.PRODUCT_MANAGEMENT}/service-parts/validate-part-number?${queryParams.toString()}`;

      const response = await fetch(url, {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
          ...authHeader,
        },
      });

      if (!response.ok) {
        let errorData;
        try {
          errorData = await response.json();
        } catch {
          errorData = null;
        }

        if (response.status === 401) {
          throw new Error("Unauthorized access. Your session may have expired.");
        } else if (response.status === 404) {
          const error = new Error("Part number is not valid for this service part.");
          error.statusCode = 404;
          throw error;
        } else if (response.status === 400) {
          const errorMessage = errorData?.error?.message || "Bad request";
          const error = new Error(errorMessage);
          error.statusCode = 400;
          error.errorData = errorData;
          throw error;
        } else if (response.status === 403) {
          throw new Error("Access forbidden.");
        } else {
          throw new Error(`API call failed with status: ${response.status}`);
        }
      }

      const responseData = await response.json();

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

/**
 * Fetches service bulletins for a product
 *
 * @param {string} partNumber - Product part number for bulletin filtering (required)
 * @param {string} serialNumber - Product serial number for bulletin filtering (optional)
 * @returns {Promise<Object>} - Service bulletins response
 */
export const getServiceBulletins = async (partNumber, serialNumber = null) => {
  const requestKey = `service-bulletins-${partNumber}-${serialNumber || "no-sn"}`;

  if (pendingRequests.has(requestKey)) {
    return pendingRequests.get(requestKey);
  }

  const requestPromise = (async () => {
    try {
      const authHeader = await tokenService.getAuthHeader();

      if (!authHeader) {
        throw new Error("Authentication required. Please log in.");
      }

      const queryParams = new URLSearchParams();
      queryParams.append("partNumber", partNumber);

      if (serialNumber) {
        queryParams.append("serialNumber", serialNumber);
      }

      const baseApiUrl = get("apiBaseUrl");
      const url = `${baseApiUrl}/${API_ROUTES.PRODUCT_MANAGEMENT}/service-bulletins?${queryParams.toString()}`;

      const response = await fetch(url, {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
          ...authHeader,
        },
      });

      if (!response.ok) {
        let errorData;
        try {
          errorData = await response.json();
        } catch {
          errorData = null;
        }

        if (response.status === 401) {
          throw new Error("Unauthorized access. Your session may have expired.");
        } else if (response.status === 404) {
          throw new Error("No service bulletins found for this product.");
        } else if (response.status === 400) {
          const errorMessage = errorData?.error?.message || "Bad request";
          const error = new Error(errorMessage);
          error.statusCode = 400;
          error.errorData = errorData;
          throw error;
        } else if (response.status === 403) {
          throw new Error("Access forbidden.");
        } else {
          throw new Error(`API call failed with status: ${response.status}`);
        }
      }

      const responseData = await response.json();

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
