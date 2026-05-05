import tokenService from "../../TokenService/tokenService";
import { get } from "../../../config/prod-config";

const pendingRequests = new Map();

/**
 * Fetches product details based on serial number, part number, and case type
 *
 * @param {string} serialNumber - Product serial number (optional for non-serializable products)
 * @param {string} partNumber - Product part number
 * @param {string} caseType - Case type (warranty, rma, repair)
 */
export const getProductDetails = async (serialNumber, partNumber, caseType) => {
  const requestKey = `${serialNumber || ""}-${partNumber}-${caseType}`;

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

      if (serialNumber) {
        queryParams.append("serialNumber", serialNumber);
      }

      queryParams.append("partNumber", partNumber);
      queryParams.append("caseType", "Dealer Warranty Claim");

      // Get the base API URL from configuration
      const baseApiUrl = get("apiBaseUrl");

      // Construct the URL
      const url = `${baseApiUrl}/products/details?${queryParams.toString()}`;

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
        } catch (parseError) {
          errorData = null;
        }

        // Handle specific error codes
        if (response.status === 401) {
          throw new Error(
            "Unauthorized access. Your session may have expired.",
          );
        } else if (response.status === 404) {
          throw new Error("Product details not found.");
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

      // Parse the response data
      const responseData = await response.json();

      // Validate the response structure matches our expected model
      if (!responseData.data || !responseData.meta) {
        console.warn("API response does not match expected model structure");
      }

      return responseData;
    } catch (error) {
      console.error("Error fetching product details:", error);
      throw error;
    } finally {
      pendingRequests.delete(requestKey);
    }
  })();

  pendingRequests.set(requestKey, requestPromise);
  return requestPromise;
};

/**
 * Fetches service part details by service part name
 *
 * @param {string} servicePartName - Service part name to look up
 * @returns {Promise<Object>} - Service part details response
 */
export const getServicePartDetails = async (servicePartName) => {
  const requestKey = `service-part-${servicePartName}`;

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

      const baseApiUrl = get("apiBaseUrl");
      const url = `${baseApiUrl}/products/service-parts/details?${queryParams.toString()}`;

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
        } catch (parseError) {
          errorData = null;
        }

        if (response.status === 401) {
          throw new Error(
            "Unauthorized access. Your session may have expired.",
          );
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
        console.warn("API response does not match expected model structure");
      }

      return responseData;
    } catch (error) {
      console.error("Error fetching service part details:", error);
      throw error;
    } finally {
      pendingRequests.delete(requestKey);
    }
  })();

  pendingRequests.set(requestKey, requestPromise);
  return requestPromise;
};

/**
 * Validates that a product part number is associated with a given service part
 *
 * @param {string} servicePartName - Service part name to look up
 * @param {string} productPartNumber - Product part number to validate
 * @returns {Promise<Object>} - Part validation response with part details
 */
export const validatePartNumberByServicePart = async (
  servicePartName,
  productPartNumber,
) => {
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
      const url = `${baseApiUrl}/products/service-parts/validate-part-number?${queryParams.toString()}`;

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
        } catch (parseError) {
          errorData = null;
        }

        if (response.status === 401) {
          throw new Error(
            "Unauthorized access. Your session may have expired.",
          );
        } else if (response.status === 404) {
          const error = new Error(
            "Part number is not valid for this service part.",
          );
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
        console.warn("API response does not match expected model structure");
      }

      return responseData;
    } catch (error) {
      console.error("Error validating part number:", error);
      throw error;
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
      const url = `${baseApiUrl}/products/service-bulletins?${queryParams.toString()}`;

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
        } catch (parseError) {
          errorData = null;
        }

        if (response.status === 401) {
          throw new Error(
            "Unauthorized access. Your session may have expired.",
          );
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
        console.warn("API response does not match expected model structure");
      }

      return responseData;
    } catch (error) {
      console.error("Error fetching service bulletins:", error);
      throw error;
    } finally {
      pendingRequests.delete(requestKey);
    }
  })();

  pendingRequests.set(requestKey, requestPromise);
  return requestPromise;
};
