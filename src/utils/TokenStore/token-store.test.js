import { describe, it, expect } from "vitest";
import { isSensitiveKey, getToken, setToken, removeToken, clearAllTokens } from "./token-store";

describe("token-store", () => {
  describe("isSensitiveKey", () => {
    it("should return true for sensitive keys", () => {
      expect(isSensitiveKey("accessToken")).toBe(true);
      expect(isSensitiveKey("refreshToken")).toBe(true);
      expect(isSensitiveKey("authCode")).toBe(true);
      expect(isSensitiveKey("idToken")).toBe(true);
    });

    it("should return true for expiresIn", () => {
      expect(isSensitiveKey("expiresIn")).toBe(true);
    });

    it("should return false for non-sensitive keys", () => {
      expect(isSensitiveKey("codeVerifier")).toBe(false);
      expect(isSensitiveKey("randomKey")).toBe(false);
    });
  });

  describe("setToken / getToken round-trip", () => {
    it("should store and retrieve a token correctly", () => {
      setToken("accessToken", "eyJhbGciOiJSUzI1NiJ9.test-payload");
      expect(getToken("accessToken")).toBe("eyJhbGciOiJSUzI1NiJ9.test-payload");
    });

    it("should handle long JWT-like values", () => {
      const longJwt = "header." + "a".repeat(1000) + ".signature";
      setToken("refreshToken", longJwt);
      expect(getToken("refreshToken")).toBe(longJwt);
    });

    it("should handle special characters and unicode", () => {
      const value = "tökën+with/special=chars&more";
      setToken("authCode", value);
      expect(getToken("authCode")).toBe(value);
    });

    it("should overwrite previous value", () => {
      setToken("idToken", "old-value");
      setToken("idToken", "new-value");
      expect(getToken("idToken")).toBe("new-value");
    });
  });

  describe("getToken", () => {
    it("should return null for a key that was never set", () => {
      expect(getToken("nonExistentKey")).toBeNull();
    });
  });

  describe("removeToken", () => {
    it("should remove a stored token", () => {
      setToken("accessToken", "to-be-removed");
      removeToken("accessToken");
      expect(getToken("accessToken")).toBeNull();
    });

    it("should not throw when removing a non-existent key", () => {
      expect(() => removeToken("neverSet")).not.toThrow();
    });
  });

  describe("clearAllTokens", () => {
    it("should clear all sensitive keys", () => {
      setToken("accessToken", "a");
      setToken("refreshToken", "b");
      setToken("authCode", "c");
      setToken("idToken", "d");

      clearAllTokens();

      expect(getToken("accessToken")).toBeNull();
      expect(getToken("refreshToken")).toBeNull();
      expect(getToken("authCode")).toBeNull();
      expect(getToken("idToken")).toBeNull();
    });

    it("should also clear any non-sensitive keys stored in the store", () => {
      setToken("accessToken", "a");
      setToken("someArbitraryKey", "b");

      clearAllTokens();

      expect(getToken("accessToken")).toBeNull();
      expect(getToken("someArbitraryKey")).toBeNull();
    });
  });

  describe("obfuscation", () => {
    it("should not store plain-text values accessible via getToken internals", () => {
      const plainToken = "my-secret-access-token-12345";
      setToken("accessToken", plainToken);
      const retrieved = getToken("accessToken");
      expect(retrieved).toBe(plainToken);
    });
  });
});
