import tokenService from "../TokenService/tokenService";
import { get } from "../../config/prod-config";
import { API_ROUTES } from "../../enums/apiRoutes";

const buildSupportProductsUrl = ({ recordType, apiVersion }) => {
  const queryParams = new URLSearchParams();
  queryParams.append("recordType", recordType);
  if (apiVersion) {
    queryParams.append("api-version", apiVersion);
  }

  const baseApiUrl = get("apiBaseUrl") || "/api";
  return `${baseApiUrl}/${API_ROUTES.PRODUCT_MANAGEMENT}/support-geospatial-products?${queryParams.toString()}`;
};

const handleSupportProductsError = async (response) => {
  if (response.status === 400) {
    const errorData = await response.json();
    throw {
      status: 400,
      message: errorData.error?.message || "Bad request",
      code: errorData.error?.code,
      details: errorData.error?.details,
    };
  }
  if (response.status === 401) {
    throw new Error("Unauthorized access. Your session may have expired.");
  }
  if (response.status === 403) {
    throw new Error("Forbidden. You don't have permission to access support products.");
  }
  if (response.status === 404) {
    throw new Error("Support products not found for the selected record type.");
  }
  if (response.status === 500) {
    throw new Error("Server error occurred while fetching support products.");
  }
  throw new Error(`API call failed with status: ${response.status}`);
};

export const SupportProductsService = {
  getSupportProducts: async ({ recordType, apiVersion } = {}) => {
    if (!recordType || typeof recordType !== "string") {
      throw new Error("recordType is required to fetch support products.");
    }

    const authHeader = await tokenService.getAuthHeader();
    if (!authHeader) {
      throw new Error("Authentication required. Please log in.");
    }

    const url = buildSupportProductsUrl({ recordType, apiVersion });
    const response = await fetch(url, {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
        ...authHeader,
      },
    });

    if (!response.ok) {
      await handleSupportProductsError(response);
    }

    const responseData = await response.json();
    return {
      items: responseData?.data?.items || [],
      meta: responseData?.meta || null,
    };
  },
};

export default SupportProductsService;
