import tokenService from "../TokenService/tokenService";
import { get } from "../../config/prod-config";
import { API_ROUTES } from "../../enums/apiRoutes";

export const BannersService = {
  fetchBanners: async (accountId) => {
    const authHeader = await tokenService.getAuthHeader();

    if (!authHeader) {
      throw new Error("Authentication required. Please log in.");
    }

    const baseApiUrl = get("apiBaseUrl") || "/api";
    const queryParams = new URLSearchParams({ accountId });
    const url = `${baseApiUrl}/${API_ROUTES.ACCOUNT_MANAGEMENT}/banners?${queryParams}`;

    const response = await fetch(url, {
      headers: {
        "Content-Type": "application/json",
        ...authHeader,
      },
    });

    if (!response.ok) {
      await BannersService.handleApiError(response);
    }

    const { data } = await response.json();

    if (!Array.isArray(data)) {
      throw new Error("Unexpected response shape: data is not an array.");
    }

    return data;
  },

  handleApiError: async (response) => {
    if (response.status === 401) {
      throw new Error("Unauthorized access. Your session may have expired.");
    }
    if (response.status === 403) {
      throw new Error("Forbidden. You don't have permission to access this resource.");
    }
    if (response.status === 404) {
      throw new Error("Banners resource not found.");
    }
    if (response.status === 400) {
      const errorData = await response.json();
      throw {
        status: 400,
        message: errorData.error?.message || "Bad request",
        code: errorData.error?.code,
        details: errorData.error?.details,
      };
    }
    if (response.status === 500) {
      throw new Error("Server error occurred while fetching banners.");
    }
    throw new Error(`Banners API call failed with status: ${response.status}`);
  },
};

export default BannersService;
