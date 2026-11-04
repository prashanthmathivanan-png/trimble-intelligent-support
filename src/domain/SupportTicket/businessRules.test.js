import { describe, it, expect } from "vitest";
import {
  isCivilConstruction,
  isGeospatial,
  isTrimbleAdvancedPositioning,
  getSubsetOptions,
  getAutoSubset,
  INDUSTRIES_WITH_PRODUCT_SEARCH,
  INDUSTRIES_WITHOUT_LICENSING_ISSUE,
} from "./businessRules";
import { SUPPORT_INDUSTRIES } from "../../enums/supportTicketEnum";

describe("predicates", () => {
  it("isCivilConstruction identifies Civil Construction", () => {
    expect(isCivilConstruction(SUPPORT_INDUSTRIES.CIVIL_CONSTRUCTION)).toBe(true);
    expect(isCivilConstruction(SUPPORT_INDUSTRIES.GEOSPATIAL)).toBe(false);
  });

  it("isGeospatial identifies Geospatial", () => {
    expect(isGeospatial(SUPPORT_INDUSTRIES.GEOSPATIAL)).toBe(true);
    expect(isGeospatial(SUPPORT_INDUSTRIES.CIVIL_CONSTRUCTION)).toBe(false);
  });

  it("isTrimbleAdvancedPositioning identifies TAP", () => {
    expect(isTrimbleAdvancedPositioning(SUPPORT_INDUSTRIES.TRIMBLE_ADVANCED_POSITIONING)).toBe(
      true
    );
    expect(isTrimbleAdvancedPositioning(SUPPORT_INDUSTRIES.GEOSPATIAL)).toBe(false);
  });
});

describe("getSubsetOptions", () => {
  it("returns options for Civil Construction (with blank placeholder)", () => {
    const opts = getSubsetOptions(SUPPORT_INDUSTRIES.CIVIL_CONSTRUCTION);
    expect(opts[0]).toEqual({ label: "", value: "" });
    expect(opts.length).toBeGreaterThan(1);
  });

  it("returns options for TAP without a blank placeholder", () => {
    const opts = getSubsetOptions(SUPPORT_INDUSTRIES.TRIMBLE_ADVANCED_POSITIONING);
    expect(opts.every((o) => o.value !== "")).toBe(true);
    expect(opts.length).toBeGreaterThanOrEqual(1);
  });

  it("returns options for Geospatial (with blank placeholder)", () => {
    const opts = getSubsetOptions(SUPPORT_INDUSTRIES.GEOSPATIAL);
    expect(opts[0]).toEqual({ label: "", value: "" });
    expect(opts.length).toBeGreaterThan(1);
  });

  it("returns an empty array for an unknown industry", () => {
    expect(getSubsetOptions("Unknown Industry")).toEqual([]);
    expect(getSubsetOptions("")).toEqual([]);
    expect(getSubsetOptions(undefined)).toEqual([]);
  });
});

describe("getAutoSubset", () => {
  it("returns the single TAP subset automatically", () => {
    const auto = getAutoSubset(SUPPORT_INDUSTRIES.TRIMBLE_ADVANCED_POSITIONING);
    expect(auto).toBeTruthy();
    expect(typeof auto).toBe("string");
  });

  it("returns empty string for multi-option industries (no auto-select)", () => {
    expect(getAutoSubset(SUPPORT_INDUSTRIES.CIVIL_CONSTRUCTION)).toBe("");
    expect(getAutoSubset(SUPPORT_INDUSTRIES.GEOSPATIAL)).toBe("");
  });

  it("returns empty string for unknown industry", () => {
    expect(getAutoSubset("")).toBe("");
  });
});

describe("rule constants", () => {
  it("INDUSTRIES_WITH_PRODUCT_SEARCH includes Geospatial", () => {
    expect(INDUSTRIES_WITH_PRODUCT_SEARCH).toContain(SUPPORT_INDUSTRIES.GEOSPATIAL);
  });

  it("INDUSTRIES_WITH_PRODUCT_SEARCH does not include Civil Construction", () => {
    expect(INDUSTRIES_WITH_PRODUCT_SEARCH).not.toContain(SUPPORT_INDUSTRIES.CIVIL_CONSTRUCTION);
  });

  it("INDUSTRIES_WITHOUT_LICENSING_ISSUE includes TAP and Geospatial", () => {
    expect(INDUSTRIES_WITHOUT_LICENSING_ISSUE).toContain(
      SUPPORT_INDUSTRIES.TRIMBLE_ADVANCED_POSITIONING
    );
    expect(INDUSTRIES_WITHOUT_LICENSING_ISSUE).toContain(SUPPORT_INDUSTRIES.GEOSPATIAL);
  });

  it("INDUSTRIES_WITHOUT_LICENSING_ISSUE does not include Civil Construction", () => {
    expect(INDUSTRIES_WITHOUT_LICENSING_ISSUE).not.toContain(SUPPORT_INDUSTRIES.CIVIL_CONSTRUCTION);
  });
});
