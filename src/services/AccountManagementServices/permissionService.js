import tokenService from "../TokenService/tokenService";
import { get } from "../../config/prod-config";
import NotificationsService from "../NotificationsService/notificationsService";
import { API_ROUTES } from "../../enums/apiRoutes";

/**
 * Handle API error responses for accounts and roles
 * @private
 */
const handleAccountsApiError = async (response) => {
  const errorHandlers = {
    400: async () => {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(
        errorData?.error?.message || "Bad request - invalid authorization header format"
      );
    },
    401: () => {
      throw new Error("Unauthorized access. Your session may have expired or token is invalid.");
    },
    403: async () => {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData?.error?.message || "Access forbidden - insufficient permissions");
    },
    429: () => {
      throw new Error("Rate limit exceeded. Please try again later.");
    },
    500: () => {
      throw new Error("Internal server error. Please try again later.");
    },
  };

  const handler = errorHandlers[response.status];
  if (handler) {
    await handler();
  } else {
    throw new Error(`API call failed with status: ${response.status}`);
  }
};

/**
 * Validate the response structure and data
 * @private
 */
const validateAccountsResponse = (responseData) => {
  if (!responseData.data) {
    throw new Error("Invalid response format from permissions API");
  }

  if (!responseData.data.accountId || !responseData.data.roles) {
    throw new Error("Missing required fields in permissions response");
  }

  if (!Array.isArray(responseData.data.roles)) {
    throw new Error("Roles must be an array");
  }

  const validRoles = ["InternalUser", "ExternalUser"];
  const hasValidRoles = responseData.data.roles.some((role) => validRoles.includes(role));

  if (!hasValidRoles) {
    throw new Error(
      `Unexpected roles values: ${responseData.data.roles.join(", ")}. Expected one of: ${validRoles.join(", ")}`
    );
  }
};

/**
 * Process and set notification last seen timestamp if valid
 * @private
 */
const processNotificationTimestamp = (timestamp) => {
  if (typeof timestamp !== "string" || timestamp.length === 0) {
    return;
  }

  try {
    const date = new Date(timestamp);
    if (isNaN(date.getTime())) {
      return;
    }

    const fifteenDaysAgo = new Date();
    fifteenDaysAgo.setDate(fifteenDaysAgo.getDate() - 15);

    if (date >= fifteenDaysAgo) {
      NotificationsService.setNotificationLastSeenAt(timestamp);
    }
  } catch {
    // Invalid date format, ignore and keep previous stored timestamp
  }
};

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
export const getAccountsAndRoles = async () => {
  const authHeader = await tokenService.getAuthHeader();

  if (!authHeader) {
    throw new Error("Authentication required. Please log in.");
  }

  const baseApiUrl = get("apiBaseUrl") || "/api";
  const url = `${baseApiUrl}/${API_ROUTES.ACCOUNT_MANAGEMENT}/accounts-and-roles`;

  const response = await fetch(url, {
    method: "GET",
    headers: {
      "Content-Type": "application/json",
      ...authHeader,
    },
  });

  if (!response.ok) {
    await handleAccountsApiError(response);
  }

  const responseData = await response.json();
  validateAccountsResponse(responseData);

  if (responseData.data.notificationLastSeenAt) {
    processNotificationTimestamp(responseData.data.notificationLastSeenAt);
  }

  return responseData;
};
