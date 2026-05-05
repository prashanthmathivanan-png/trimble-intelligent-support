import tokenService from "../../TokenService/tokenService";
import { get } from "../../../config/prod-config";

/**
 * Fetches pricing for service parts
 *
 * @param {string} fchPartyId - The FCH Party ID (distribution partner account ID)
 * @param {Array<string>} partNumbers - Array of part numbers (max 50 per request)
 * @returns {Promise} - Promise that resolves with parts pricing data
 */
export const getPartsPricing = async (fchPartyId, partNumbers) => {
  if (!fchPartyId) {
    throw new Error("FCH Party ID is required");
  }

  if (!partNumbers || partNumbers.length === 0) {
    throw new Error("Part numbers are required");
  }

  if (partNumbers.length > 50) {
    throw new Error("Maximum 50 part numbers allowed per request");
  }

  const authHeader = await tokenService.getAuthHeader();
  if (!authHeader) {
    throw new Error("Authentication required. Please log in.");
  }

  const partNumbersString = partNumbers.join(",");

  const queryParams = new URLSearchParams({
    fchPartyId,
    partNumbers: partNumbersString,
  });

  const baseApiUrl = get("apiBaseUrl");
  const url = `${baseApiUrl}/expense/parts/pricing?${queryParams.toString()}`;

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
      500: "Server error occurred while fetching parts pricing.",
    };

    const message =
      errorMessages[response.status] ||
      `API call failed with status: ${response.status}`;
    throw new Error(message);
  }

  const responseData = await response.json();

  if (!responseData.data) {
    console.warn("API response does not contain expected data structure");
  }

  return responseData;
};

/**
 * Fetches pricing for multiple parts with automatic batching
 * Splits requests into batches of 50 parts
 *
 * @param {string} fchPartyId - The FCH Party ID
 * @param {Array<string>} partNumbers - Array of part numbers (any length)
 * @returns {Promise<Array>} - Combined pricing data from all batches
 */
export const getPartsPricingBatched = async (fchPartyId, partNumbers) => {
  if (!partNumbers || partNumbers.length === 0) {
    return [];
  }

  const BATCH_SIZE = 50;
  const batches = [];

  for (let i = 0; i < partNumbers.length; i += BATCH_SIZE) {
    batches.push(partNumbers.slice(i, i + BATCH_SIZE));
  }

  const batchPromises = batches.map((batch) =>
    getPartsPricing(fchPartyId, batch),
  );

  try {
    const batchResults = await Promise.all(batchPromises);

    const combinedData = batchResults.reduce((acc, result) => {
      if (result.data && Array.isArray(result.data)) {
        return [...acc, ...result.data];
      }
      return acc;
    }, []);

    return combinedData;
  } catch (error) {
    console.error("Error fetching batched parts pricing:", error);
    throw error;
  }
};

const PartsPricingService = {
  getPartsPricing,
  getPartsPricingBatched,
};

export default PartsPricingService;
