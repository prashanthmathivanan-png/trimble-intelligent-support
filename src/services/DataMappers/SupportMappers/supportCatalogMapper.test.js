import { describe, it, expect } from "vitest";
import {
  mapChannelOptions,
  mapBusinessAreaOptions,
  findCatalogEntry,
  getAutoBusinessArea,
  getAutoSelectedValue,
  mapCatalogSelection,
} from "./supportCatalogMapper";

const catalogItems = [
  {
    catalogId: "c-geo-survey",
    businessSectorLabel: "Geospatial",
    businessSectorValue: "GEO",
    coreApplicationLabel: "Survey",
    coreApplicationValue: "SURVEY",
    recordTypeId: "rt-survey",
  },
  {
    catalogId: "c-geo-mgis",
    businessSectorLabel: "Geospatial",
    businessSectorValue: "GEO",
    coreApplicationLabel: "MGIS",
    coreApplicationValue: "MGIS",
    recordTypeId: "rt-mgis",
  },
  {
    catalogId: "c-tap",
    businessSectorLabel: "Trimble Advanced Positioning",
    businessSectorValue: "TAP",
    coreApplicationLabel: "TAP - Realtime Networks",
    coreApplicationValue: "TAP_RTN",
    recordTypeId: "rt-tap",
  },
];

describe("mapChannelOptions", () => {
  it("returns unique channels with a blank placeholder", () => {
    expect(mapChannelOptions(catalogItems)).toEqual([
      { label: "", value: "" },
      { label: "Geospatial", value: "Geospatial" },
      { label: "Trimble Advanced Positioning", value: "Trimble Advanced Positioning" },
    ]);
  });

  it("returns an empty array when there are no items", () => {
    expect(mapChannelOptions([])).toEqual([]);
    expect(mapChannelOptions()).toEqual([]);
  });
});

describe("mapBusinessAreaOptions", () => {
  it("returns areas for the selected channel with a blank placeholder when there are many", () => {
    expect(mapBusinessAreaOptions(catalogItems, "Geospatial")).toEqual([
      { label: "", value: "" },
      { label: "Survey", value: "Survey" },
      { label: "MGIS", value: "MGIS" },
    ]);
  });

  it("omits the blank placeholder when a channel has exactly one area", () => {
    expect(mapBusinessAreaOptions(catalogItems, "Trimble Advanced Positioning")).toEqual([
      { label: "TAP - Realtime Networks", value: "TAP - Realtime Networks" },
    ]);
  });

  it("matches a channel by value as well as label", () => {
    expect(mapBusinessAreaOptions(catalogItems, "GEO").map((o) => o.value)).toContain("Survey");
  });

  it("returns an empty array when no channel is selected", () => {
    expect(mapBusinessAreaOptions(catalogItems, "")).toEqual([]);
  });
});

describe("findCatalogEntry", () => {
  it("finds the pair by label", () => {
    const entry = findCatalogEntry(catalogItems, "Geospatial", "Survey");
    expect(entry?.catalogId).toBe("c-geo-survey");
    expect(entry?.recordTypeId).toBe("rt-survey");
  });

  it("finds the pair by catalog value codes", () => {
    const entry = findCatalogEntry(catalogItems, "GEO", "SURVEY");
    expect(entry?.catalogId).toBe("c-geo-survey");
  });

  it("returns null when the pair is missing", () => {
    expect(findCatalogEntry(catalogItems, "Geospatial", "Unknown")).toBeNull();
    expect(findCatalogEntry(catalogItems, "", "Survey")).toBeNull();
  });
});

describe("getAutoSelectedValue", () => {
  it("returns the only real option", () => {
    expect(getAutoSelectedValue([{ label: "TAP", value: "TAP" }])).toBe("TAP");
  });

  it("returns empty string when there are multiple real options", () => {
    expect(
      getAutoSelectedValue([
        { label: "", value: "" },
        { label: "Survey", value: "Survey" },
        { label: "MGIS", value: "MGIS" },
      ])
    ).toBe("");
  });
});

describe("getAutoBusinessArea", () => {
  it("returns the single area for TAP", () => {
    expect(getAutoBusinessArea(catalogItems, "Trimble Advanced Positioning")).toBe(
      "TAP - Realtime Networks"
    );
  });

  it("returns empty string when the channel has multiple areas", () => {
    expect(getAutoBusinessArea(catalogItems, "Geospatial")).toBe("");
  });
});

describe("mapCatalogSelection", () => {
  it("copies catalog ids and value codes onto the form selection", () => {
    const entry = findCatalogEntry(catalogItems, "Geospatial", "Survey");
    expect(mapCatalogSelection(entry, "Geospatial", "Survey")).toEqual({
      businessSector: "Geospatial",
      businessSectorValue: "GEO",
      coreApplication: "Survey",
      coreApplicationValue: "SURVEY",
      catalogId: "c-geo-survey",
      recordTypeId: "rt-survey",
    });
  });

  it("falls back to the selected labels when no catalog row is found", () => {
    expect(mapCatalogSelection(null, "Geospatial", "Survey")).toEqual({
      businessSector: "Geospatial",
      businessSectorValue: "Geospatial",
      coreApplication: "Survey",
      coreApplicationValue: "Survey",
      catalogId: "",
      recordTypeId: "",
    });
  });
});
