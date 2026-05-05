/**
 * Permission Utilities
 *
 * Manages user permissions and roless using in-memory caching.
 * This is for UX optimization only - the backend always validates permissions via Bearer token.
 *
 * Security Note:
 * - Permissions are cached in memory (not localStorage) to prevent easy tampering
 * - Cache is cleared on page refresh, requiring re-validation
 * - Backend is the source of truth for all authorization decisions
 * - Concurrent fetch deduplication prevents multiple simultaneous API calls
 */

import { getAccountsAndRoless } from "../../services/WarrantyClaimServices/TechnicianManagementService/permissionService";

// In-memory cache for user permissions
let permissionCache = null;

// In-flight fetch promise for deduplication
let pendingFetch = null;

/**
 * Fetches user permissions from the API and caches them in memory
 *
 * Implements concurrent fetch deduplication: if multiple calls happen simultaneously,
 * they will all receive the same Promise and share the result.
 *
 * @returns {Promise<Object>} Permission object with roles and accountId
 * @throws {Error} If API call fails or returns invalid data
 */
export const fetchUserPermissions = async () => {
  // If there's already a fetch in progress, return that promise
  if (pendingFetch) {
    return pendingFetch;
  }

  // Create a new fetch promise
  pendingFetch = (async () => {
    try {
      const response = await getAccountsAndRoless();

      if (!response || !response.data) {
        throw new Error("Invalid response from permissions API");
      }

      // Cache the permissions in memory
      permissionCache = {
        roles: response.data.roles,
        accountId: response.data.accountId,
        fetchedAt: Date.now(),
      };

      return permissionCache;
    } catch (error) {
      console.error("Error fetching user permissions:", error);
      throw error;
    } finally {
      // Clear the pending fetch promise
      pendingFetch = null;
    }
  })();

  return pendingFetch;
};

/**
 * Gets the cached user roless
 *
 * @returns {string[]|null} Array of user roless (['InternalUser'] or ['ExternalUser']) or null if not cached
 */
export const getUserRoles = () => {
  return permissionCache?.roles || null;
};

/**
 * Gets the cached account ID
 *
 * @returns {string|null} Account ID or null if not cached
 */
export const getUserAccountId = () => {
  return permissionCache?.accountId || null;
};

/**
 * Gets all cached permission data
 *
 * @returns {Object|null} Full permission cache or null if not cached
 */
export const getPermissionCache = () => {
  return permissionCache;
};

/**
 * Checks if permissions are currently cached
 *
 * @returns {boolean} True if permissions are cached in memory
 */
export const hasPermissionCache = () => {
  return permissionCache !== null;
};

/**
 * Checks if user has the required roles
 *
 * @param {string} requiredRoles - The roles to check for ('InternalUser' or 'ExternalUser')
 * @returns {boolean} True if user has the required roles
 */
export const hasRoles = (requiredRoles) => {
  const userRoless = getUserRoles();
  if (!userRoless || !Array.isArray(userRoless)) {
    return false;
  }
  return userRoless.includes(requiredRoles);
};

/**
 * Checks if user is an internal user
 *
 * @returns {boolean} True if user is an internal user
 */
export const isInternalUser = () => {
  return hasRoles("InternalUser");
};

/**
 * Checks if user is an external user
 *
 * @returns {boolean} True if user is an external user
 */
export const isExternalUser = () => {
  return hasRoles("ExternalUser");
};

/**
 * Main permission check function
 * Uses cached permissions if available, otherwise fetches from API
 *
 * @returns {Promise<Object>} Permission object with roles and accountId
 */
export const checkPermissions = async () => {
  if (hasPermissionCache()) {
    return permissionCache;
  }
  return await fetchUserPermissions();
};

/**
 * Clears the permission cache and any pending fetch
 * Should be called on logout or token refresh
 */
export const clearPermissions = () => {
  permissionCache = null;
  pendingFetch = null;
};

/**
 * Helper to determine if an error is retryable (network or server errors)
 * @param {Error} error - The error to check
 * @returns {boolean} True if the error is retryable
 */
const isRetryableError = (error) => {
  // Network errors (fetch failed)
  if (
    error.message?.includes("Failed to fetch") ||
    error.message?.includes("Network")
  ) {
    return true;
  }
  // Server errors (500)
  if (
    error.message?.includes("500") ||
    error.message?.includes("Internal server error")
  ) {
    return true;
  }
  return false;
};

/**
 * Validates that the user has permission to access the application
 * For now, both internal and external users have access
 *
 * Implements retry logic for transient network/server errors to improve UX.
 *
 * @param {number} maxRetries - Maximum number of retry attempts for transient errors
 * @returns {Promise<boolean>} True if user has access
 * @throws {Error} If permissions cannot be fetched or user lacks access
 */
export const validateAccess = async (maxRetries = 1) => {
  let lastError = null;
  let attempt = 0;

  while (attempt <= maxRetries) {
    try {
      const permissions = await checkPermissions();
      const roless = permissions?.roles;

      // Validate roless is an array
      if (!Array.isArray(roless)) {
        return false;
      }

      // For now, both internal and external users have access
      if (roless.includes("InternalUser") || roless.includes("ExternalUser")) {
        return true;
      }

      return false;
    } catch (error) {
      lastError = error;

      // Only retry for retryable errors (network, 500)
      if (isRetryableError(error) && attempt < maxRetries) {
        attempt++;
        console.warn(
          `Retrying permission validation (attempt ${attempt}/${maxRetries})`,
        );
        // Wait before retrying (exponential backoff)
        await new Promise((resolve) => setTimeout(resolve, 1000 * attempt));
        continue;
      }

      // Non-retryable error or max retries reached
      console.error("Error validating access:", error);
      throw error;
    }
  }

  // Should never reach here, but just in case
  throw lastError;
};
