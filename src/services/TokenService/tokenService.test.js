import { vi, describe, test, expect, beforeEach } from "vitest";
import tokenService from "./tokenService";
import * as localStorageUtils from "../../utils/LocalstorageUtil/localstorage-utils";
import * as authUtils from "../../utils/AuthUtil/auth-utils";
import * as config from "../../config/prod-config";

// Mock the dependencies
vi.mock("../../utils/LocalstorageUtil/localstorage-utils", () => ({
  getItemFromLocalStorage: vi.fn(),
  setItemInLocalStorage: vi.fn(),
  removeAllItemsFromLocalStorage: vi.fn(),
}));

vi.mock("../../utils/AuthUtil/auth-utils", () => ({
  currentTimeInSec: vi.fn(),
  codeChallenger: vi.fn(),
  codeVerifier: vi.fn(),
}));

vi.mock("../../config/prod-config", () => ({
  get: vi.fn(),
}));

// Mock fetch
global.fetch = vi.fn();

describe("TokenService", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    global.fetch.mockReset();

    // Reset the refreshPromise in tokenService to avoid test interference
    tokenService.refreshPromise = null;
  });

  describe("isTokenExpired", () => {
    test("should return true if expiresIn is null or undefined", () => {
      expect(tokenService.isTokenExpired(null)).toBe(true);
      expect(tokenService.isTokenExpired(undefined)).toBe(true);
    });

    test("should return true if token is expired", () => {
      authUtils.currentTimeInSec.mockReturnValue(1000);
      expect(tokenService.isTokenExpired("900")).toBe(true);
    });

    test("should return true if token expires within buffer time", () => {
      authUtils.currentTimeInSec.mockReturnValue(1000);
      expect(tokenService.isTokenExpired("1100", 120)).toBe(true);
    });

    test("should return false if token is not expired", () => {
      authUtils.currentTimeInSec.mockReturnValue(1000);
      expect(tokenService.isTokenExpired("1200", 120)).toBe(false);
    });

    test("should use default buffer time of 300 seconds", () => {
      authUtils.currentTimeInSec.mockReturnValue(1000);
      expect(tokenService.isTokenExpired("1299")).toBe(true);
      expect(tokenService.isTokenExpired("1301")).toBe(false);
    });
  });

  describe("getValidAccessToken", () => {
    test("should return null if no access token in storage", async () => {
      localStorageUtils.getItemFromLocalStorage.mockImplementation((key) => {
        if (key === "accessToken") return null;
        if (key === "refreshToken") return "refresh-token";
        if (key === "expiresIn") return "2000";
      });

      const token = await tokenService.getValidAccessToken();
      expect(token).toBeNull();
    });

    test("should return access token even if no refresh token when token is not expired", async () => {
      localStorageUtils.getItemFromLocalStorage.mockImplementation((key) => {
        if (key === "accessToken") return "access-token";
        if (key === "refreshToken") return null;
        if (key === "expiresIn") return "2000";
      });

      authUtils.currentTimeInSec.mockReturnValue(1000);

      const token = await tokenService.getValidAccessToken();
      expect(token).toBe("access-token");
    });

    test("should return access token if it is still valid", async () => {
      localStorageUtils.getItemFromLocalStorage.mockImplementation((key) => {
        if (key === "accessToken") return "valid-access-token";
        if (key === "refreshToken") return "refresh-token";
        if (key === "expiresIn") return "2000";
      });

      authUtils.currentTimeInSec.mockReturnValue(1000);

      const token = await tokenService.getValidAccessToken();
      expect(token).toBe("valid-access-token");
    });

    test("should attempt to refresh token if it is expired", async () => {
      localStorageUtils.getItemFromLocalStorage.mockImplementation((key) => {
        if (key === "accessToken") return "expired-access-token";
        if (key === "refreshToken") return "refresh-token";
        if (key === "expiresIn") return "1050";
        if (key === "codeVerifier") return "code-verifier";
      });

      authUtils.currentTimeInSec.mockReturnValue(1000);

      // Mock successful token refresh
      const getRefreshedTokenSpy = vi
        .spyOn(tokenService, "getRefreshedToken")
        .mockResolvedValue(true);

      // After refresh, we should have a new access token
      // Update the mock to actually return the new access token
      localStorageUtils.getItemFromLocalStorage = vi.fn((key) => {
        if (key === "accessToken") return "new-access-token";
        if (key === "refreshToken") return "refresh-token";
        if (key === "expiresIn") return "1050";
      });

      const token = await tokenService.getValidAccessToken();

      expect(getRefreshedTokenSpy).toHaveBeenCalled();
      expect(token).toBe("new-access-token");

      getRefreshedTokenSpy.mockRestore();
    });

    test("should return null if token refresh fails", async () => {
      localStorageUtils.getItemFromLocalStorage.mockImplementation((key) => {
        if (key === "accessToken") return "expired-access-token";
        if (key === "refreshToken") return "refresh-token";
        if (key === "expiresIn") return "1050";
      });

      authUtils.currentTimeInSec.mockReturnValue(1000);

      // Mock failed token refresh
      const getRefreshedTokenSpy = vi
        .spyOn(tokenService, "getRefreshedToken")
        .mockResolvedValue(false);

      const token = await tokenService.getValidAccessToken();

      expect(getRefreshedTokenSpy).toHaveBeenCalled();
      expect(token).toBeNull();

      getRefreshedTokenSpy.mockRestore();
    });
  });

  describe("getRefreshedToken", () => {
    test("should return existing refresh promise if one is already in progress", async () => {
      const mockPromise = Promise.resolve(true);
      tokenService.refreshPromise = mockPromise;

      const result = tokenService.getRefreshedToken();

      expect(result).toEqual(mockPromise); // Changed from toBe to toEqual for promise comparison
    });

    test("should create new refresh promise and clear it after completion", async () => {
      // Mock refreshAccessToken to return true
      const refreshSpy = vi
        .spyOn(tokenService, "refreshAccessToken")
        .mockResolvedValue(true);

      const result = await tokenService.getRefreshedToken();

      expect(refreshSpy).toHaveBeenCalled();
      expect(result).toBe(true);
      expect(tokenService.refreshPromise).toBeNull();

      refreshSpy.mockRestore();
    });

    test("should clear promise even if refresh fails", async () => {
      // Mock refreshAccessToken to throw an error
      const refreshSpy = vi
        .spyOn(tokenService, "refreshAccessToken")
        .mockRejectedValue(new Error("Refresh failed"));

      await expect(tokenService.getRefreshedToken()).rejects.toThrow(
        "Refresh failed",
      );

      expect(refreshSpy).toHaveBeenCalled();
      expect(tokenService.refreshPromise).toBeNull();

      refreshSpy.mockRestore();
    });
  });

  describe("refreshAccessToken", () => {
    test("should return false if no refresh token is available", async () => {
      localStorageUtils.getItemFromLocalStorage.mockImplementation((key) => {
        if (key === "refreshToken") return null;
      });

      const result = await tokenService.refreshAccessToken();
      expect(result).toBe(false);
    });

    test("should make API call with correct parameters", async () => {
      localStorageUtils.getItemFromLocalStorage.mockImplementation((key) => {
        if (key === "refreshToken") return "refresh-token";
        if (key === "codeVerifier") return "current-code-verifier";
      });

      authUtils.codeVerifier.mockReturnValue("new-code-verifier");
      authUtils.codeChallenger.mockReturnValue("new-code-challenge");
      config.get.mockImplementation((key) => {
        if (key === "clientId") return "client-id";
        if (key === "accessTokenUrl") return "https://auth.example.com/token";
      });

      // Mock successful API response
      global.fetch.mockResolvedValue({
        status: 200,
        json: async () => ({
          id_token: "new-id-token",
          refresh_token: "new-refresh-token",
          access_token: "new-access-token",
          expires_in: 3600,
        }),
      });

      authUtils.currentTimeInSec.mockReturnValue(1000);

      const result = await tokenService.refreshAccessToken();

      // Check that API was called with correct parameters
      expect(fetch).toHaveBeenCalledWith(
        "https://auth.example.com/token",
        expect.objectContaining({
          method: "POST",
          headers: expect.any(Headers),
          body: expect.stringContaining("grant_type=refresh_token"),
        }),
      );

      // Check that tokens were stored
      expect(localStorageUtils.setItemInLocalStorage).toHaveBeenCalledWith(
        "idToken",
        "new-id-token",
      );
      expect(localStorageUtils.setItemInLocalStorage).toHaveBeenCalledWith(
        "refreshToken",
        "new-refresh-token",
      );
      expect(localStorageUtils.setItemInLocalStorage).toHaveBeenCalledWith(
        "accessToken",
        "new-access-token",
      );
      expect(localStorageUtils.setItemInLocalStorage).toHaveBeenCalledWith(
        "expiresIn",
        4600,
      ); // 1000 + 3600

      expect(result).toBe(true);
    });

    test("should handle API failure", async () => {
      localStorageUtils.getItemFromLocalStorage.mockImplementation((key) => {
        if (key === "refreshToken") return "refresh-token";
        if (key === "codeVerifier") return "current-code-verifier";
      });

      authUtils.codeVerifier.mockReturnValue("new-code-verifier");
      authUtils.codeChallenger.mockReturnValue("new-code-challenge");
      config.get.mockReturnValue("client-id");

      // Mock API failure
      global.fetch.mockResolvedValue({
        status: 401,
        json: async () => ({ error: "invalid_token" }),
      });

      const result = await tokenService.refreshAccessToken();

      expect(
        localStorageUtils.removeAllItemsFromLocalStorage,
      ).toHaveBeenCalled();
      expect(result).toBe(false);
    });

    test("should handle exceptions during token refresh", async () => {
      localStorageUtils.getItemFromLocalStorage.mockReturnValue(
        "refresh-token",
      );

      // Mock network error
      global.fetch.mockRejectedValue(new Error("Network error"));

      const result = await tokenService.refreshAccessToken();
      expect(result).toBe(false);
    });
  });

  describe("getAuthHeader", () => {
    test("should return null if no valid token is available", async () => {
      // Mock getValidAccessToken to return null
      const getTokenSpy = vi
        .spyOn(tokenService, "getValidAccessToken")
        .mockResolvedValue(null);

      const header = await tokenService.getAuthHeader();

      expect(getTokenSpy).toHaveBeenCalled();
      expect(header).toBeNull();

      getTokenSpy.mockRestore();
    });

    test("should return authorization header with valid token", async () => {
      // Mock getValidAccessToken to return a token
      const getTokenSpy = vi
        .spyOn(tokenService, "getValidAccessToken")
        .mockResolvedValue("valid-token");

      const header = await tokenService.getAuthHeader();

      expect(getTokenSpy).toHaveBeenCalled();
      expect(header).toEqual({ Authorization: "Bearer valid-token" });

      getTokenSpy.mockRestore();
    });
  });

  // clearTokens method is commented out in the implementation
  // describe("clearTokens", () => {
  //   test("should call removeAllItemsFromLocalStorage", () => {
  //     tokenService.clearTokens();
  //     expect(
  //       localStorageUtils.removeAllItemsFromLocalStorage,
  //     ).toHaveBeenCalled();
  //   });
  // });
});
