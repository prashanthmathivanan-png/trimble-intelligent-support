import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import * as authUtils from "./auth-utils";
import * as localStorageUtils from "../LocalstorageUtil/localstorage-utils";

// Mock the Web Crypto API
const mockGetRandomValues = vi.fn((array) => {
  // Fill array with deterministic values for testing
  for (let i = 0; i < array.length; i++) {
    array[i] = i % 26; // Will produce predictable lowercase letters a-z
  }
  return array;
});

// Mock the localStorage utility
vi.mock("../LocalstorageUtil/localstorage-utils", () => ({
  setItemInLocalStorage: vi.fn(),
}));

describe("Authentication Utilities", () => {
  beforeEach(() => {
    // Set up the mock for crypto API
    const originalCrypto = global.crypto;
    if (originalCrypto) {
      vi.spyOn(global.crypto, "getRandomValues").mockImplementation(
        mockGetRandomValues,
      );
    } else {
      // If crypto doesn't exist in the test environment, mock it
      Object.defineProperty(global, "crypto", {
        value: { getRandomValues: mockGetRandomValues },
        writable: true,
      });
    }

    // Mock Date.now for predictable time values
    vi.spyOn(Date, "now").mockReturnValue(1626912000000); // Fixed timestamp

    // Clear all mock calls before each test
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe("codeVerifier", () => {
    it("should generate a code verifier and store it in localStorage", () => {
      const result = authUtils.codeVerifier();

      // Check that crypto.getRandomValues was called with a Uint8Array
      expect(mockGetRandomValues).toHaveBeenCalled();
      const calledWith = mockGetRandomValues.mock.calls[0][0];
      expect(calledWith).toBeInstanceOf(Uint8Array);

      // Check that localStorage was updated with the generated verifier
      expect(localStorageUtils.setItemInLocalStorage).toHaveBeenCalledWith(
        "codeVerifier",
        expect.any(String),
      );

      // The result should be a string of the expected length
      expect(typeof result).toBe("string");
      expect(result.length).toBeGreaterThan(0);
    });
  });

  describe("codeChallenger", () => {
    it("should generate a code challenge from a verifier", () => {
      // Just test that it returns a string that looks like a code challenge
      // We can't reliably test the exact value because we can't control crypto-js without mocking it
      const result = authUtils.codeChallenger("test-verifier");

      // It should be a string with no + or / or = characters
      expect(typeof result).toBe("string");
      expect(result.length).toBeGreaterThan(0);
      expect(result).not.toContain("+");
      expect(result).not.toContain("/");
      expect(result).not.toContain("=");
    });
  });

  describe("currentTimeInSec", () => {
    it("should return the current time in seconds", () => {
      const result = authUtils.currentTimeInSec();

      // Our mocked Date.now() returns 1626912000000 ms
      // Converted to seconds, that's 1626912000
      expect(result).toBe(1626912000);
    });

    it("should use the Math.floor function to truncate milliseconds", () => {
      // Mock Date.now to return a value with milliseconds
      Date.now.mockReturnValueOnce(1626912000123);

      const result = authUtils.currentTimeInSec();

      // Should truncate the milliseconds
      expect(result).toBe(1626912000);
    });
  });
});
