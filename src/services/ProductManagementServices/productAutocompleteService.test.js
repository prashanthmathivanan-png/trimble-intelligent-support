import { describe, test, expect, beforeEach, vi } from "vitest";
import tokenService from "../TokenService/tokenService";
import { getSerialAutocomplete, mapSerialAutocompleteItem } from "./productAutocompleteService";
import { API_ROUTES } from "../../enums/apiRoutes";

vi.mock("../TokenService/tokenService", () => ({
  default: {
    getAuthHeader: vi.fn(),
  },
}));

vi.mock("../../config/prod-config", () => ({
  get: vi.fn(() => "http://localhost/api"),
}));

describe("productAutocompleteService", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    global.fetch = vi.fn();
    tokenService.getAuthHeader.mockResolvedValue({
      Authorization: "Bearer test-token",
    });
  });

  describe("mapSerialAutocompleteItem", () => {
    test("maps a serial string onto the suggestion option", () => {
      const item = mapSerialAutocompleteItem("6041F00505", 0);

      expect(item.label).toBe("6041F00505");
      expect(item.inputValue).toBe("6041F00505");
      expect(item.serialNumber).toBe("6041F00505");
      expect(item.value).toBe("6041F00505::0");
      expect(item.subLabel).toBe("");
    });
  });

  describe("getSerialAutocomplete", () => {
    test("requests the typed term without changing case", async () => {
      global.fetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          data: ["6041F00505"],
          meta: { version: "1.1" },
        }),
      });

      const items = await getSerialAutocomplete("sx1", { signal: undefined });

      expect(items[0].inputValue).toBe("6041F00505");
      const [url, request] = global.fetch.mock.calls[0];
      expect(url).toBe(
        `http://localhost/api/${API_ROUTES.PRODUCT_MANAGEMENT}/products/autocomplete?searchTerm=sx1&limit=20&api-version=1.1`
      );
      expect(request.headers.Authorization).toBe("Bearer test-token");
    });

    test("treats an empty data array as no matches", async () => {
      global.fetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({ data: [], meta: { version: "1.1" } }),
      });

      await expect(getSerialAutocomplete("041")).resolves.toEqual([]);
    });

    test("throws a 400 error and does not treat it as an empty list", async () => {
      global.fetch.mockResolvedValueOnce({
        ok: false,
        status: 400,
        json: async () => ({ error: { message: "Search Term is too short" } }),
      });

      await expect(getSerialAutocomplete("ab")).rejects.toMatchObject({
        message: "Search Term is too short",
        statusCode: 400,
      });
    });

    test("throws when authentication is missing", async () => {
      tokenService.getAuthHeader.mockResolvedValueOnce(null);

      await expect(getSerialAutocomplete("sx1")).rejects.toThrow("Authentication required");
    });

    test("marks server failures with a 500 status code", async () => {
      global.fetch.mockResolvedValueOnce({
        ok: false,
        status: 500,
        json: async () => ({}),
      });

      await expect(getSerialAutocomplete("sx1")).rejects.toMatchObject({
        statusCode: 500,
      });
    });
  });
});
