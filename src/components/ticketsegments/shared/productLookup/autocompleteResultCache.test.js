import { describe, it, expect } from "vitest";
import {
  createAutocompleteResultCache,
  getAutocompleteSessionCache,
  resetAutocompleteSessionCache,
} from "./autocompleteResultCache";

describe("createAutocompleteResultCache", () => {
  it("drops the least recently used term once the limit is reached", () => {
    const cache = createAutocompleteResultCache({ limit: 2 });

    cache.write("604", [{ label: "604" }]);
    cache.write("605", [{ label: "605" }]);
    cache.read("604");
    cache.write("606", [{ label: "606" }]);

    expect(cache.read("605")).toBeUndefined();
    expect(cache.read("604")).toEqual([{ label: "604" }]);
    expect(cache.read("606")).toEqual([{ label: "606" }]);
  });

  it("keeps a stored term with no time limit", () => {
    const cache = createAutocompleteResultCache();

    cache.write("604", []);

    expect(cache.read("604")).toEqual([]);
    expect(cache.size()).toBe(1);
  });

  it("returns the same cache for the browser session", () => {
    resetAutocompleteSessionCache();
    const first = getAutocompleteSessionCache();
    first.write("123", [{ label: "123" }]);

    expect(getAutocompleteSessionCache().read("123")).toEqual([{ label: "123" }]);
  });
});
