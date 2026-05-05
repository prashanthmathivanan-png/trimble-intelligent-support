import tokenService from "../../TokenService/tokenService";
import { get } from "../../../config/prod-config";

/**
 * Formats a part number string into the UI option object shape
 */
const formatPartOption = (part) => ({
  label: part,
  value: part,
  visibleInMenu: true,
  focused: false,
  disabled: false,
  checkbox: false,
});

/**
 * Fetches part numbers for a given serial number and returns them formatted for the UI
 *
 * @param {string} serialNumber - Product serial number (required)
 * @returns {Promise<Array>} - Promise that resolves with an array of formatted part option objects
 */
export const getPartNumbers = async (serialNumber) => {
  try {
    if (!serialNumber || typeof serialNumber !== "string") {
      throw new Error(
        "serialNumber (string) is required to fetch part numbers.",
      );
    }

    const authHeader = await tokenService.getAuthHeader();

    if (!authHeader) {
      throw new Error("Authentication required. Please log in.");
    }

    const baseApiUrl = get("apiBaseUrl");
    const url = `${baseApiUrl}/products/serial/${serialNumber}/parts`;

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
        return [];
      } else {
        throw new Error(`API call failed with status: ${response.status}`);
      }
    }

    const payload = await response.json();
    const rawParts = Array.isArray(payload)
      ? payload
      : payload && payload.data
        ? payload.data
        : [];

    const stringParts = rawParts.map((p) => String(p));
    return stringParts.map(formatPartOption);
  } catch (error) {
    console.warn("Error fetching part numbers:", error);
    throw error;
  }
};
