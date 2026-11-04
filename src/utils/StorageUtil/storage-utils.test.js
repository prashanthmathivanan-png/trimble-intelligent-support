import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { getItem, setItem, updateItem, getList, removeItem, removeAllItems } from "./storage-utils";
import * as tokenStore from "../TokenStore/token-store";

function createStorageMock() {
  let store = {};
  return {
    getItem: vi.fn((key) => store[key] || null),
    setItem: vi.fn((key, value) => {
      store[key] = value.toString();
    }),
    removeItem: vi.fn((key) => {
      delete store[key];
    }),
    clear: vi.fn(() => {
      store = {};
    }),
  };
}

describe("storage-utils", () => {
  beforeEach(() => {
    Object.defineProperty(window, "localStorage", {
      value: createStorageMock(),
    });
    Object.defineProperty(window, "sessionStorage", {
      value: createStorageMock(),
    });
  });

  afterEach(() => {
    vi.clearAllMocks();
    vi.restoreAllMocks();
  });

  describe("getItem", () => {
    it("should retrieve a non-sensitive item from localStorage", () => {
      localStorage.setItem("testKey", "testValue");

      const result = getItem("testKey");

      expect(localStorage.getItem).toHaveBeenCalledWith("testKey");
      expect(result).toBe("testValue");
    });

    it("should return null for non-existent non-sensitive keys", () => {
      const result = getItem("nonExistentKey");

      expect(localStorage.getItem).toHaveBeenCalledWith("nonExistentKey");
      expect(result).toBeNull();
    });

    it("should read sensitive keys from in-memory token store, not localStorage", () => {
      const spy = vi.spyOn(tokenStore, "getToken").mockReturnValue("in-memory-token");

      const result = getItem("accessToken");

      expect(spy).toHaveBeenCalledWith("accessToken");
      expect(localStorage.getItem).not.toHaveBeenCalled();
      expect(result).toBe("in-memory-token");
    });

    it("should return null for sensitive keys not in memory", () => {
      const spy = vi.spyOn(tokenStore, "getToken").mockReturnValue(null);

      const result = getItem("refreshToken");

      expect(spy).toHaveBeenCalledWith("refreshToken");
      expect(result).toBeNull();
    });

    it("should read codeVerifier from sessionStorage, not localStorage", () => {
      sessionStorage.setItem("codeVerifier", "my-verifier");

      const result = getItem("codeVerifier");

      expect(sessionStorage.getItem).toHaveBeenCalledWith("codeVerifier");
      expect(localStorage.getItem).not.toHaveBeenCalled();
      expect(result).toBe("my-verifier");
    });
  });

  describe("setItem", () => {
    it("should set a non-sensitive item in localStorage", () => {
      setItem("testKey", "testValue");

      expect(localStorage.setItem).toHaveBeenCalledWith("testKey", "testValue");
    });

    it("should store sensitive keys in memory, not localStorage", () => {
      const spy = vi.spyOn(tokenStore, "setToken");

      setItem("accessToken", "my-token");

      expect(spy).toHaveBeenCalledWith("accessToken", "my-token");
      expect(localStorage.setItem).not.toHaveBeenCalled();
    });

    it("should store all in-memory keys in memory, not localStorage", () => {
      const spy = vi.spyOn(tokenStore, "setToken");
      const inMemoryKeys = ["accessToken", "refreshToken", "authCode", "idToken", "expiresIn"];

      inMemoryKeys.forEach((key) => {
        setItem(key, `val-${key}`);
      });

      expect(spy).toHaveBeenCalledTimes(inMemoryKeys.length);
      expect(localStorage.setItem).not.toHaveBeenCalled();
    });

    it("should store expiresIn in memory, not localStorage", () => {
      const spy = vi.spyOn(tokenStore, "setToken");

      setItem("expiresIn", "123456");

      expect(spy).toHaveBeenCalledWith("expiresIn", "123456");
      expect(localStorage.setItem).not.toHaveBeenCalled();
      expect(sessionStorage.setItem).not.toHaveBeenCalled();
    });

    it("should store codeVerifier in sessionStorage, not localStorage", () => {
      const spy = vi.spyOn(tokenStore, "setToken");

      setItem("codeVerifier", "my-verifier");

      expect(spy).not.toHaveBeenCalled();
      expect(localStorage.setItem).not.toHaveBeenCalled();
      expect(sessionStorage.setItem).toHaveBeenCalledWith("codeVerifier", "my-verifier");
    });
  });

  describe("updateItem", () => {
    it("should add new items to an empty list", () => {
      const newItems = [{ id: 1, name: "Item 1" }];
      updateItem("testList", newItems);

      expect(localStorage.setItem).toHaveBeenCalledWith("testList", JSON.stringify(newItems));
    });

    it("should update existing list with new items", () => {
      const existingItems = [{ id: 1, name: "Item 1" }];
      localStorage.setItem("testList", JSON.stringify(existingItems));

      const newItems = [{ id: 2, name: "Item 2" }];
      updateItem("testList", newItems);

      const expected = [...existingItems, ...newItems];
      expect(localStorage.setItem).toHaveBeenCalledWith("testList", JSON.stringify(expected));
    });

    it("should not add duplicate items", () => {
      const existingItems = [{ id: 1, name: "Item 1" }];
      localStorage.setItem("testList", JSON.stringify(existingItems));

      const newItems = [{ id: 1, name: "Item 1" }];
      updateItem("testList", newItems);

      expect(localStorage.setItem).toHaveBeenCalledWith("testList", JSON.stringify(existingItems));
    });

    it("should handle invalid JSON by replacing with new data", () => {
      localStorage.setItem("testList", "invalid-json");

      const newItems = [{ id: 1, name: "Item 1" }];
      updateItem("testList", newItems);

      expect(localStorage.setItem).toHaveBeenCalledWith("testList", JSON.stringify(newItems));
    });
  });

  describe("getList", () => {
    it("should retrieve a list from localStorage", () => {
      const testList = [{ id: 1, name: "Item 1" }];
      localStorage.setItem("testList", JSON.stringify(testList));

      const result = getList("testList");

      expect(localStorage.getItem).toHaveBeenCalledWith("testList");
      expect(result).toEqual(testList);
    });

    it("should return an empty array for non-existent keys", () => {
      const result = getList("nonExistentKey");

      expect(localStorage.getItem).toHaveBeenCalledWith("nonExistentKey");
      expect(result).toEqual([]);
    });

    it("should return an empty array for invalid JSON", () => {
      localStorage.setItem("testList", "invalid-json");

      const result = getList("testList");

      expect(localStorage.getItem).toHaveBeenCalledWith("testList");
      expect(result).toEqual([]);
    });
  });

  describe("removeItem", () => {
    it("should remove a non-sensitive item from localStorage", () => {
      localStorage.setItem("testKey", "testValue");

      removeItem("testKey");

      expect(localStorage.removeItem).toHaveBeenCalledWith("testKey");
    });

    it("should remove sensitive keys from in-memory store, not localStorage", () => {
      const spy = vi.spyOn(tokenStore, "removeToken");

      removeItem("accessToken");

      expect(spy).toHaveBeenCalledWith("accessToken");
      expect(localStorage.removeItem).not.toHaveBeenCalled();
      expect(sessionStorage.removeItem).not.toHaveBeenCalled();
    });

    it("should remove codeVerifier from sessionStorage, not localStorage", () => {
      const spy = vi.spyOn(tokenStore, "removeToken");

      removeItem("codeVerifier");

      expect(spy).not.toHaveBeenCalled();
      expect(sessionStorage.removeItem).toHaveBeenCalledWith("codeVerifier");
      expect(localStorage.removeItem).not.toHaveBeenCalled();
    });
  });

  describe("removeAllItems", () => {
    it("should clear in-memory store, sessionStorage, and localStorage", () => {
      const spy = vi.spyOn(tokenStore, "clearAllTokens");

      localStorage.setItem("testKey1", "testValue1");
      sessionStorage.setItem("codeVerifier", "my-verifier");

      removeAllItems();

      expect(spy).toHaveBeenCalled();
      expect(sessionStorage.clear).toHaveBeenCalled();
      expect(localStorage.clear).toHaveBeenCalled();
    });
  });
});
