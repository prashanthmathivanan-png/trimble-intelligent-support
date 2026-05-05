import tokenService from "../../TokenService/tokenService";
import { get } from "../../../config/prod-config";

/**
 * Fetches failure options for a selected symptom and part number
 *
 * @param {string} symptomId - Symptom identifier
 * @param {string} partNumber - Product part number to determine product family
 * @returns {Promise} - Promise that resolves with failure options in the following format:
 * {
 *   data: [
 *     string
 *   ],
 *   meta: {
 *     version: string,
 *     timestamp: string,
 *     requestId: string,
 *     correlationId: string,
 *     processingTime: string
 *   }
 * }
 */
export const getFailuresBySymptom = async (symptomId, partNumber) => {
  try {
    // Get authorization header
    const authHeader = await tokenService.getAuthHeader();

    if (!authHeader) {
      throw new Error("Authentication required. Please log in.");
    }

    // Build the query parameters
    const queryParams = new URLSearchParams();
    queryParams.append("partNumber", partNumber);

    // Get the base API URL from configuration
    const baseApiUrl = get("apiBaseUrl") || "/api";

    // Construct the URL
    const url = `${baseApiUrl}/products/symptoms/${encodeURIComponent(symptomId)}/failures?${queryParams.toString()}`;

    // Make the API call with authentication token
    const response = await fetch(url, {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
        ...authHeader, // Include the Authorization header with the token
      },
    });

    // Check if the response is successful
    if (!response.ok) {
      // Handle specific error codes
      if (response.status === 401) {
        throw new Error("Unauthorized access. Your session may have expired.");
      } else if (response.status === 404) {
        throw new Error(
          "Failure options not found for the specified symptom and part number.",
        );
      } else {
        throw new Error(`API call failed with status: ${response.status}`);
      }
    }

    // Parse the response data
    const responseData = await response.json();

    // Validate the response structure matches our expected model
    if (!responseData.data || !responseData.meta) {
      console.warn("API response does not match expected model structure");
    }

    return responseData;
  } catch (error) {
    console.error("Error fetching failures by symptom:", error);
    throw error;
  }
};

export default {
  getFailuresBySymptom,
};
