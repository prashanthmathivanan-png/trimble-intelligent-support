/**
 * Return Address Service
 *
 * Adapter for return address lookup (Salesforce-synced Account Site Addresses).
 * Falls back to fixture data when explicitly enabled or when no account is available yet.
 */

import tokenService from "../TokenService/tokenService";
import { get } from "../../config/prod-config";
import { API_ROUTES } from "../../enums/apiRoutes";

/**
 * Maps a Site Address API record to the internal UI address shape.
 * @param {Object} site - Raw Site Address record
 * @returns {Object} Mapped address
 */
const mapSiteAddress = (site = {}) => ({
  addressId: site.salesforceId || site.addressId || site.id || "",
  fchPartySiteId: site.fchPartySiteId || "",
  recipientName: site.name || site.recipientName || "",
  addressLine1: site.addressLine1 || site.street || "",
  addressLine2: site.addressLine2 || "",
  city: site.city || "",
  state: site.state || site.stateProvince || "",
  countryName: site.country || site.countryName || "",
  postalCode: site.postalCode || site.zip || "",
});

export const ReturnAddressService = {
  /**
   * Fetches return (Account Site) addresses for the given account.
   * Falls back to fixture data when the backend endpoint is unavailable.
   *
   * @param {string} accountId - Account ID (fchPartyId) to look up addresses for
   * @param {Object} [options]
   * @param {string} [options.filter] - Free-text search term
   * @param {number} [options.page] - Page number (1-indexed)
   * @param {number} [options.limit] - Page size
   * @param {AbortSignal} [options.signal]
   * @returns {Promise<{data: Array<{addressId, recipientName, addressLine1, addressLine2, city, state, countryName, postalCode}>, pagination: {total, hasNextPage, hasPreviousPage}}>}
   */
  getReturnAddresses: async (accountId, { filter = "", page = 1, limit = 12, signal } = {}) => {
    const authHeader = await tokenService.getAuthHeader();
    if (!authHeader) {
      throw new Error("Authentication required. Please log in.");
    }

    const baseApiUrl = get("apiBaseUrl") || "/api";
    const queryParams = new URLSearchParams({ "api-version": "1.0" });
    if (filter) queryParams.append("filter", filter);
    if (page) queryParams.append("page", page);
    if (limit) queryParams.append("limit", limit);

    const url = `${baseApiUrl}/${API_ROUTES.ACCOUNT_MANAGEMENT}/${accountId}/site-addresses?${queryParams.toString()}`;

    const response = await fetch(url, {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
        ...authHeader,
      },
      signal,
    });

    if (!response.ok) {
      if (response.status === 401) {
        throw new Error("Unauthorized access. Your session may have expired.");
      }
      if (response.status === 403) {
        throw new Error("Forbidden. You don't have permission to access this resource.");
      }
      if (response.status === 404) {
        return { data: [], pagination: { total: 0, hasNextPage: false, hasPreviousPage: false } };
      }
      throw new Error(`Failed to fetch return addresses: ${response.status}`);
    }

    const responseBody = await response.json();
    const items = Array.isArray(responseBody?.data) ? responseBody.data : [];
    const rawPagination = responseBody?.pagination || {};

    return {
      data: items.map(mapSiteAddress),
      pagination: {
        total: rawPagination.totalItems ?? items.length,
        hasNextPage: rawPagination.hasNext ?? false,
        hasPreviousPage: rawPagination.hasPrevious ?? false,
      },
    };
  },
};

export default ReturnAddressService;
