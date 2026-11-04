import tokenService from "../TokenService/tokenService";
import { get } from "../../config/prod-config";
import { API_ROUTES } from "../../enums/apiRoutes";

/**
 * Calls the DOA (Dead on Arrival) Request Reason Resolution API.
 *
 * This is a body-only, side-effect-free calculation: it recalculates only the
 * Repair or Replacement option (and its Request Reasons) when Out of Box
 * Failure is supplied or changed. No database, Salesforce, or persistence call
 * is made by the backend.
 *
 * @param {Object} context
 * @param {string} [context.serviceType] - Raw part service type from Product Details
 * @param {boolean} context.isSerialized
 * @param {string} [context.registrationStatus]
 * @param {string} [context.shipDate] - ISO date string
 * @param {boolean} context.outOfBoxFailure
 * @param {Array} [context.warranties]
 * @param {Object} [options]
 * @param {AbortSignal} [options.signal]
 * @returns {Promise<{caseType: string, requestReasons: string[]}>}
 */
export const resolveRequestReasons = async (
  {
    serviceType = null,
    isSerialized = false,
    registrationStatus = null,
    shipDate = null,
    outOfBoxFailure = false,
    warranties = [],
  } = {},
  { signal } = {}
) => {
  const authHeader = await tokenService.getAuthHeader();

  if (!authHeader) {
    throw new Error("Authentication required. Please log in.");
  }

  const baseApiUrl = get("apiBaseUrl");
  const url = `${baseApiUrl}/${API_ROUTES.PRODUCT_MANAGEMENT}/request-reasons/resolve`;

  const response = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...authHeader,
    },
    body: JSON.stringify({
      workflowType: "Return Material Authorization",
      serviceType,
      isSerialized: !!isSerialized,
      registrationStatus,
      shipDate,
      outOfBoxFailure: !!outOfBoxFailure,
      warranties: warranties || [],
    }),
    signal,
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
    }
    if (response.status === 400) {
      const errorMessage = errorData?.error?.message || "Bad request";
      const error = new Error(errorMessage);
      error.statusCode = 400;
      error.errorData = errorData;
      throw error;
    }
    throw new Error(`API call failed with status: ${response.status}`);
  }

  const responseData = await response.json();

  if (!responseData.data) {
    throw new Error("API response does not match expected model structure");
  }

  return responseData.data;
};

export default { resolveRequestReasons };
