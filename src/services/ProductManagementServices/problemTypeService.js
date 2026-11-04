import tokenService from "../TokenService/tokenService";
import { get } from "../../config/prod-config";
import { API_ROUTES } from "../../enums/apiRoutes";

/**
 * Fetches RMA Misshipment problem type options for a serialization type.
 *
 * @param {string} serializationType - "serialized" | "nonSerialized"
 * @returns {Promise<{ data: Array<{ code: string, displayName: string }>, meta: Object }>}
 */
export const getProblemTypes = async (serializationType) => {
  const authHeader = await tokenService.getAuthHeader();

  if (!authHeader) {
    throw new Error("Authentication required. Please log in.");
  }

  if (!serializationType) {
    throw new Error("serializationType is required");
  }

  const queryParams = new URLSearchParams();
  queryParams.append("serializationType", serializationType);

  const baseApiUrl = get("apiBaseUrl") || "/api";
  const url = `${baseApiUrl}/${API_ROUTES.PRODUCT_MANAGEMENT}/problem-types?${queryParams.toString()}`;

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
    }
    if (response.status === 403) {
      throw new Error("Forbidden. You don't have permission to access this resource.");
    }
    if (response.status === 400) {
      let errorData = null;
      try {
        errorData = await response.json();
      } catch {
        errorData = null;
      }
      throw {
        status: 400,
        message: errorData?.error?.message || "Unable to load problem types.",
        code: errorData?.error?.code,
      };
    }
    if (response.status === 500) {
      throw new Error("Server error occurred");
    }
    throw new Error(`API call failed with status: ${response.status}`);
  }

  const responseData = await response.json();

  if (!responseData.data || !responseData.meta) {
    throw new Error("API response does not match expected model structure");
  }

  return responseData;
};

export default {
  getProblemTypes,
};
