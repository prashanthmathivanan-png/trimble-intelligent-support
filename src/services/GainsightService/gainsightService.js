import { getUserAccountId, getUserRoles } from "../../utils/PermissionUtils/perm-utils";

let lastIdentifiedUserId = null;

const isAptrinsicAvailable = () =>
  typeof window !== "undefined" && typeof window.aptrinsic === "function";

/**
 * Gainsight PX (Aptrinsic) client helpers.
 * The SDK is loaded by gainsightBootstrap when VITE_GAINSIGHT_PX_TAG is set.
 */
export const GainsightService = {
  /**
   * Identifies the current user (and account when available) for Gainsight PX.
   * Re-sends only when the user id changes within the same SPA session.
   *
   * @param {Object} decodedToken - Decoded TID id token claims
   * @returns {boolean} True when identify was sent (or already identified for this user)
   */
  identifyCurrentUser(decodedToken) {
    if (!isAptrinsicAvailable() || !decodedToken) {
      return false;
    }

    const userId = decodedToken.sub || decodedToken.userId || decodedToken.email;

    if (!userId) {
      return false;
    }

    if (lastIdentifiedUserId === userId) {
      return true;
    }

    const user = {
      id: String(userId),
      email: decodedToken.email,
      firstName: decodedToken.given_name,
      lastName: decodedToken.family_name,
    };

    const roles = getUserRoles();
    if (roles?.[0]) {
      user.role = roles[0];
    }

    // Account is optional per Gainsight docs; send when permissions cache has it
    const accountId = getUserAccountId();
    const account = accountId ? { id: String(accountId) } : undefined;

    if (account) {
      window.aptrinsic("identify", user, account);
    } else {
      window.aptrinsic("identify", user);
    }

    lastIdentifiedUserId = userId;
    return true;
  },

  /**
   * Sends a custom event to Gainsight PX (visible under Custom Events / session insights).
   *
   * @param {string} eventName - Event name shown in Gainsight
   * @param {Object} [properties={}] - Flat event properties (string | number | boolean)
   * @returns {boolean} True when the track call was sent
   */
  track(eventName, properties = {}) {
    if (!isAptrinsicAvailable() || !eventName) {
      return false;
    }

    window.aptrinsic("track", eventName, properties);
    return true;
  },

  /**
   * Clears Gainsight user context. Call on logout before clearing auth storage.
   */
  reset() {
    lastIdentifiedUserId = null;

    if (!isAptrinsicAvailable()) {
      return;
    }

    window.aptrinsic("reset");
  },
};
