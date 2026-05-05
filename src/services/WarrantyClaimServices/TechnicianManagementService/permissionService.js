import tokenService from "../../TokenService/tokenService";
import { get } from "../../../config/prod-config";
import NotificationsService from "../../NotificationsService/notificationsService";

/**
 * Fetches account ID, roles, and notification information from the TID Bearer token
 *
 * This endpoint extracts the user's roles, account ID, and lastNotificationSeenTime from their authentication token.
 * The roles determines what level of access the user has in the application.
 * The lastNotificationSeenTime is used to initialize the notification polling system.
 *
 * @returns {Promise<Object>} Promise that resolves with account and roles information in the following format:
 * {
 *   data: {
 *     accountId: string,                    // Account identifier extracted from TID Bearer token (e.g., "ACC-12345")
 *     roles: string[],                      // Array of user roles: ["InternalUser"] or ["ExternalUser"]
 *     lastNotificationSeenTime: string      // ISO8601 timestamp of when user last viewed notifications
 *   },
 *   meta: {
 *     version: string,
 *     timestamp: string,
 *     request_id: string
 *   }
 * }
 *
 * @throws {Error} If authentication fails or API call fails
 *
 * Error Codes:
 * - 400: Bad request - malformed Authorization header or invalid token format
 * - 401: Authentication required - invalid or missing token
 * - 403: Access forbidden - insufficient permissions
 * - 429: Rate limit exceeded
 * - 500: Internal server error
 */
export const getAccountsAndRoless = async () => {
  try {
    // Get authorization header
    const authHeader = await tokenService.getAuthHeader();

    if (!authHeader) {
      throw new Error("Authentication required. Please log in.");
    }

    // Get the base API URL from configuration
    const baseApiUrl = get("apiAccountManagementUrl");

    // Construct the URL
    const url = `${baseApiUrl}/accounts-management/accounts-and-roles`;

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
      if (response.status === 400) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(
          errorData?.error?.message ||
            "Bad request - invalid authorization header format",
        );
      } else if (response.status === 401) {
        throw new Error(
          "Unauthorized access. Your session may have expired or token is invalid.",
        );
      } else if (response.status === 403) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(
          errorData?.error?.message ||
            "Access forbidden - insufficient permissions",
        );
      } else if (response.status === 429) {
        throw new Error("Rate limit exceeded. Please try again later.");
      } else if (response.status === 500) {
        throw new Error("Internal server error. Please try again later.");
      } else {
        throw new Error(`API call failed with status: ${response.status}`);
      }
    }

    // Parse the response data
    const responseData = await response.json();

    // Validate the response structure matches our expected model
    if (!responseData.data) {
      console.warn("API response does not match expected model structure");
      throw new Error("Invalid response format from permissions API");
    }

    // Validate required fields
    if (!responseData.data.accountId || !responseData.data.roles) {
      throw new Error("Missing required fields in permissions response");
    }

    // Validate roles is an array
    if (!Array.isArray(responseData.data.roles)) {
      throw new Error("Roles must be an array");
    }

    // Validate roles contains at least one of the expected values
    const validRoless = ["InternalUser", "ExternalUser"];
    const hasValidRoles = responseData.data.roles.some((roles) =>
      validRoless.includes(roles),
    );
    if (!hasValidRoles) {
      console.warn(
        `Unexpected roles values: ${responseData.data.roles.join(", ")}. Expected one of: ${validRoless.join(", ")}`,
      );
    }

    if (responseData.data.notificationLastSeenAt) {
      const timestamp = responseData.data.notificationLastSeenAt;

      if (typeof timestamp === "string" && timestamp.length > 0) {
        try {
          const date = new Date(timestamp);
          if (!isNaN(date.getTime())) {
            const fifteenDaysAgo = new Date();
            fifteenDaysAgo.setDate(fifteenDaysAgo.getDate() - 15);

            if (date >= fifteenDaysAgo) {
              NotificationsService.setNotificationLastSeenAt(timestamp);
            }
          }
        } catch (error) {
          // Invalid date format, ignore and keep previous stored timestamp
        }
      }
    }

    return responseData;
  } catch (error) {
    console.error("Error fetching accounts and roless:", error);
    throw error;
  }
};
