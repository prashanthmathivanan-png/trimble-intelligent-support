import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import {
  getItemFromLocalStorage,
  setItemInLocalStorage,
  updateItemInLocalStorage,
  getListFromLocalStorage,
  removeItemFromLocalStorage,
  removeAllItemsFromLocalStorage,
} from "./localstorage-utils";

describe("localStorage Utils", () => {
  // Setup mock localStorage
  beforeEach(() => {
    // Create a mock of localStorage
    const localStorageMock = (() => {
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
    })();

    // Replace the global localStorage with our mock
    Object.defineProperty(window, "localStorage", {
      value: localStorageMock,
    });
  });

  // Clean up after each test
  afterEach(() => {
    vi.clearAllMocks();
  });

  describe("getItemFromLocalStorage", () => {
    it("should retrieve an item from localStorage", () => {
      // Setup
      localStorage.setItem("testKey", "testValue");

      // Test
      const result = getItemFromLocalStorage("testKey");

      // Assert
      expect(localStorage.getItem).toHaveBeenCalledWith("testKey");
      expect(result).toBe("testValue");
    });

    it("should return null for non-existent keys", () => {
      // Test
      const result = getItemFromLocalStorage("nonExistentKey");

      // Assert
      expect(localStorage.getItem).toHaveBeenCalledWith("nonExistentKey");
      expect(result).toBeNull();
    });
  });

  describe("setItemInLocalStorage", () => {
    it("should set an item in localStorage", () => {
      // Test
      setItemInLocalStorage("testKey", "testValue");

      // Assert
      expect(localStorage.setItem).toHaveBeenCalledWith("testKey", "testValue");
    });
  });

  describe("updateItemInLocalStorage", () => {
    it("should add new items to an empty list", () => {
      // Test
      const newItems = [{ id: 1, name: "Item 1" }];
      updateItemInLocalStorage("testList", newItems);

      // Assert
      expect(localStorage.setItem).toHaveBeenCalledWith(
        "testList",
        JSON.stringify(newItems),
      );
    });

    it("should update existing list with new items", () => {
      // Setup
      const existingItems = [{ id: 1, name: "Item 1" }];
      localStorage.setItem("testList", JSON.stringify(existingItems));

      // Test
      const newItems = [{ id: 2, name: "Item 2" }];
      updateItemInLocalStorage("testList", newItems);

      // Assert
      const expected = [...existingItems, ...newItems];
      expect(localStorage.setItem).toHaveBeenCalledWith(
        "testList",
        JSON.stringify(expected),
      );
    });

    it("should not add duplicate items", () => {
      // Setup
      const existingItems = [{ id: 1, name: "Item 1" }];
      localStorage.setItem("testList", JSON.stringify(existingItems));

      // Test
      const newItems = [{ id: 1, name: "Item 1" }]; // Same item
      updateItemInLocalStorage("testList", newItems);

      // Assert
      expect(localStorage.setItem).toHaveBeenCalledWith(
        "testList",
        JSON.stringify(existingItems),
      );
    });

    it("should handle invalid JSON by replacing with new data", () => {
      // Setup
      localStorage.setItem("testList", "invalid-json");

      // Test
      const newItems = [{ id: 1, name: "Item 1" }];
      updateItemInLocalStorage("testList", newItems);

      // Assert
      expect(localStorage.setItem).toHaveBeenCalledWith(
        "testList",
        JSON.stringify(newItems),
      );
    });
  });

  describe("getListFromLocalStorage", () => {
    it("should retrieve a list from localStorage", () => {
      // Setup
      const testList = [{ id: 1, name: "Item 1" }];
      localStorage.setItem("testList", JSON.stringify(testList));

      // Test
      const result = getListFromLocalStorage("testList");

      // Assert
      expect(localStorage.getItem).toHaveBeenCalledWith("testList");
      expect(result).toEqual(testList);
    });

    it("should return an empty array for non-existent keys", () => {
      // Test
      const result = getListFromLocalStorage("nonExistentKey");

      // Assert
      expect(localStorage.getItem).toHaveBeenCalledWith("nonExistentKey");
      expect(result).toEqual([]);
    });

    it("should return an empty array for invalid JSON", () => {
      // Setup
      localStorage.setItem("testList", "invalid-json");

      // Test
      const result = getListFromLocalStorage("testList");

      // Assert
      expect(localStorage.getItem).toHaveBeenCalledWith("testList");
      expect(result).toEqual([]);
    });
  });

  describe("removeItemFromLocalStorage", () => {
    it("should remove an item from localStorage", () => {
      // Setup
      localStorage.setItem("testKey", "testValue");

      // Test
      removeItemFromLocalStorage("testKey");

      // Assert
      expect(localStorage.removeItem).toHaveBeenCalledWith("testKey");
    });
  });

  describe("removeAllItemsFromLocalStorage", () => {
    it("should clear all items from localStorage", () => {
      // Setup
      localStorage.setItem("testKey1", "testValue1");
      localStorage.setItem("testKey2", "testValue2");

      // Test
      removeAllItemsFromLocalStorage();

      // Assert
      expect(localStorage.clear).toHaveBeenCalled();
    });
  });
});
