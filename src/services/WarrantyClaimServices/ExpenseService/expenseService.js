import tokenService from "../../TokenService/tokenService";
import { get } from "../../../config/prod-config";
import { API_ROUTES } from "../../../enums/apiRoutes";

/**
 * Fetches account rates for expenses based on FCH Party ID and Business Area
 *
 * @param {string} fchPartyId - The FCH Party ID (distribution partner account ID)
 * @param {string} businessArea - The business area from product information
 * @returns {Promise} - Promise that resolves with account rates in the following format:
 * {
 *   data: {
 *     // Account rates data structure from API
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
export const getAccountRates = async (fchPartyId, businessArea) => {
  if (!fchPartyId) {
    throw new Error("FCH Party ID is required");
  }

  if (!businessArea) {
    throw new Error("Business Area is required");
  }

  const authHeader = await tokenService.getAuthHeader();
  if (!authHeader) {
    throw new Error("Authentication required. Please log in.");
  }

  const queryParams = new URLSearchParams({
    fchPartyId,
    businessArea,
  });

  const baseApiUrl = get("apiBaseUrl");
  const url = `${baseApiUrl}/${API_ROUTES.EXPENSE_MANAGEMENT}/account/rates?${queryParams.toString()}`;

  const response = await fetch(url, {
    method: "GET",
    headers: {
      "Content-Type": "application/json",
      ...authHeader,
    },
  });

  if (!response.ok) {
    const errorMessages = {
      400: "Invalid request parameters.",
      401: "Unauthorized access. Your session may have expired.",
      404: "Account rates not found for the provided parameters.",
      500: "Server error occurred while fetching account rates.",
    };

    const message =
      errorMessages[response.status] || `API call failed with status: ${response.status}`;
    throw new Error(message);
  }

  const responseData = await response.json();

  if (!responseData.data) {
    throw new Error("API response does not contain expected data structure");
  }

  return responseData;
};

const ExpenseService = {
  getAccountRates,
};

export default ExpenseService;
