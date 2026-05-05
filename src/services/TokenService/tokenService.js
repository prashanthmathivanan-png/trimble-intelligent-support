import {
  getItemFromLocalStorage,
  setItemInLocalStorage,
  removeAllItemsFromLocalStorage,
} from "../../utils/LocalstorageUtil/localstorage-utils";
import {
  currentTimeInSec,
  codeChallenger,
  codeVerifier,
} from "../../utils/AuthUtil/auth-utils";
import { get } from "../../config/prod-config";
import { clearPermissions } from "../../utils/PermissionUtils/perm-utils";

class TokenService {
  constructor() {
    this.refreshPromise = false;
  }

  /**
   * Gets a valid access token, refreshing if necessary
   * @returns {Promise<string|null>} The valid access token or null if unable to get a token
   */
  async getValidAccessToken() {
    const accessToken = getItemFromLocalStorage("accessToken");
    const refreshToken = getItemFromLocalStorage("refreshToken");
    const expiresIn = getItemFromLocalStorage("expiresIn");

    if (
      this.isTokenExpired(expiresIn) ||
      !accessToken ||
      accessToken === "undefined"
    ) {
      const refreshSuccess = await this.getRefreshedToken();

      if (refreshSuccess) {
        return getItemFromLocalStorage("accessToken");
      } else {
        return null;
      }
    }

    // Token is still valid
    return accessToken;
  }

  /**
   * Manages token refresh operations to prevent multiple simultaneous refreshes
   * @returns {Promise<boolean>} True if refresh was successful
   */
  async getRefreshedToken() {
    // If a refresh is already in progress, return the existing promise
    if (this.refreshPromise === true) {
      return this.refreshPromise;
    }
    // Create a new refresh promise and store it
    this.refreshPromise = this.refreshAccessToken().finally(() => {
      // Clear the promise when done
      this.refreshPromise = null;
    });

    return this.refreshPromise;
  }

  /**
   * Checks if a token is expired or about to expire
   * @param {string} expiresIn - Timestamp when token expires
   * @param {number} bufferSeconds - Buffer time in seconds (default: 120s = 2min)
   * @returns {boolean} True if token is expired or about to expire
   */
  isTokenExpired(expiresIn, bufferSeconds = 300) {
    if (!expiresIn) return true;

    const expiryTime = parseInt(expiresIn);
    const currentTime = currentTimeInSec();

    return expiryTime - currentTime < bufferSeconds;
  }

  /**
   * Refreshes the access token using the refresh token
   * @returns {Promise<boolean>} True if refresh was successful
   */
  async refreshAccessToken() {
    const refreshToken = getItemFromLocalStorage("refreshToken");

    if (!refreshToken) {
      return false;
    }

    try {
      // Get the previous code verifier that matches the challenge used in the last token request
      const currentCodeVerifier = getItemFromLocalStorage("codeVerifier");

      // Generate a new code verifier and challenge for the next refresh
      const newCodeVerifier = codeVerifier();
      const newCodeChallenge = codeChallenger(newCodeVerifier);

      let parameters = {
        grant_type: "refresh_token",
        refresh_token: refreshToken,
        client_id: get("clientId"),
        code_verifier: currentCodeVerifier,
        code_challenge: newCodeChallenge,
        code_challenge_method: "S256",
      };

      const formBody = Object.entries(parameters)
        .map(
          ([key, value]) =>
            encodeURIComponent(key) + "=" + encodeURIComponent(value ?? ""),
        )
        .join("&");

      const response = await fetch(get("accessTokenUrl"), {
        headers: new Headers({
          "Content-Type": "application/x-www-form-urlencoded",
        }),
        method: "POST",
        body: formBody,
      });

      if (response.status !== 200) {
        removeAllItemsFromLocalStorage();
        clearPermissions(); // Clear permission cache when tokens are cleared
        return false;
      }

      const responseData = await response.json();
      setItemInLocalStorage("idToken", responseData.id_token);
      setItemInLocalStorage("refreshToken", responseData.refresh_token);
      setItemInLocalStorage("accessToken", responseData.access_token);
      setItemInLocalStorage(
        "expiresIn",
        currentTimeInSec() + responseData.expires_in,
      );

      return true;
    } catch (error) {
      return false;
    }
  }

  /**
   * Utility method to create an Authorization header with a valid token
   * @returns {Promise<Object|null>} Authorization header object or null if no valid token
   */
  async getAuthHeader() {
    const token = await this.getValidAccessToken();

    if (!token) {
      return null;
    }

    return {
      Authorization: `Bearer ${token}`,
    };
  }

  /**
   * Clears all tokens from local storage and permission cache
   */
  // clearTokens() {
  //   removeAllItemsFromLocalStorage();
  //   clearPermissions(); // Clear permission cache when tokens are cleared
  // }
}

// Export singleton instance
const tokenService = new TokenService();
export default tokenService;
