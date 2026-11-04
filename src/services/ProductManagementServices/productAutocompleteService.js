import tokenService from "../TokenService/tokenService";
import { get } from "../../config/prod-config";
import { API_ROUTES } from "../../enums/apiRoutes";

export const AUTOCOMPLETE_DEFAULT_LIMIT = 20;
export const AUTOCOMPLETE_API_VERSION = "1.1";

const AUTOCOMPLETE_OPTION_DEFAULTS = {
  visibleInMenu: true,
  focused: false,
  disabled: false,
  checkbox: false,
};

const toAutocompleteOption = ({ label, inputValue, value, subLabel, extras }) => ({
  ...AUTOCOMPLETE_OPTION_DEFAULTS,
  label,
  value,
  inputValue,
  subLabel,
  tooltipContent: subLabel || undefined,
  ...extras,
});

/**
 * Maps one serial autocomplete entry. `data` is a list of serial strings.
 * @param {string} serialNumber
 * @param {number} index
 */
export const mapSerialAutocompleteItem = (serialNumber, index) => {
  const serial = typeof serialNumber === "string" ? serialNumber : "";

  return toAutocompleteOption({
    label: serial,
    inputValue: serial,
    value: `${serial}::${index}`,
    subLabel: "",
    extras: {
      serialNumber: serial,
    },
  });
};

const throwForAutocompleteStatus = async (response) => {
  let errorData = null;
  try {
    errorData = await response.json();
  } catch {
    errorData = null;
  }

  if (response.status === 401) {
    const error = new Error("Unauthorized access. Your session may have expired.");
    error.statusCode = 401;
    throw error;
  }

  if (response.status === 403) {
    const error = new Error("Forbidden. You don't have permission to access this resource.");
    error.statusCode = 403;
    throw error;
  }

  if (response.status === 400) {
    const error = new Error(errorData?.error?.message || "Bad request");
    error.statusCode = 400;
    error.errorData = errorData;
    throw error;
  }

  if (response.status >= 500) {
    const error = new Error("Server error occurred");
    error.statusCode = response.status;
    throw error;
  }

  const error = new Error(`API call failed with status: ${response.status}`);
  error.statusCode = response.status;
  throw error;
};

const fetchAutocomplete = async (
  path,
  searchTerm,
  { limit = AUTOCOMPLETE_DEFAULT_LIMIT, signal } = {},
  mapItem
) => {
  const authHeader = await tokenService.getAuthHeader();

  if (!authHeader) {
    const error = new Error("Authentication required. Please log in.");
    error.statusCode = 401;
    throw error;
  }

  const queryParams = new URLSearchParams();
  queryParams.set("searchTerm", searchTerm);
  queryParams.set("limit", String(limit));
  queryParams.set("api-version", AUTOCOMPLETE_API_VERSION);

  const baseApiUrl = get("apiBaseUrl") || "/api";
  const url = `${baseApiUrl}/${API_ROUTES.PRODUCT_MANAGEMENT}/${path}?${queryParams.toString()}`;

  const response = await fetch(url, {
    method: "GET",
    signal,
    headers: {
      "Content-Type": "application/json",
      ...authHeader,
    },
  });

  if (!response.ok) {
    await throwForAutocompleteStatus(response);
  }

  const responseData = await response.json();
  if (!Array.isArray(responseData?.data)) {
    throw new Error("API response does not match expected model structure");
  }

  return responseData.data.map(mapItem);
};

/**
 * Inventory serial typeahead. Sends `searchTerm` exactly as typed.
 * @param {string} searchTerm
 * @param {{ limit?: number, signal?: AbortSignal }} [options]
 */
export const getSerialAutocomplete = (searchTerm, options) =>
  fetchAutocomplete("products/autocomplete", searchTerm, options, mapSerialAutocompleteItem);
