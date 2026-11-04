import { describe, expect, it } from "vitest";
import {
  filterSupportProductRows,
  mapSupportProductsToRows,
  paginateRows,
} from "./supportProductsMapper";

const items = [
  {
    recordType: "rt-1",
    productFamilyLabel: "GNSS",
    productFamilyValue: "GNSS",
    productNameLabel: "R12",
    productNameValue: "R12",
  },
  {
    recordType: "rt-1",
    productFamilyLabel: "Total Stations",
    productFamilyValue: "TOTAL",
    productNameLabel: "S9",
    productNameValue: "S9",
  },
];

describe("mapSupportProductsToRows", () => {
  it("maps catalog products to modal rows", () => {
    const rows = mapSupportProductsToRows(items);
    expect(rows).toHaveLength(2);
    expect(rows[0]).toEqual(
      expect.objectContaining({
        name: "R12",
        productFamilyLabel: "GNSS",
        productNameValue: "R12",
      })
    );
  });
});

describe("filterSupportProductRows", () => {
  it("returns all rows when search is empty", () => {
    const rows = mapSupportProductsToRows(items);
    expect(filterSupportProductRows(rows, "")).toHaveLength(2);
  });

  it("filters by name or family case-insensitively", () => {
    const rows = mapSupportProductsToRows(items);
    expect(filterSupportProductRows(rows, "gnss")).toHaveLength(1);
    expect(filterSupportProductRows(rows, "s9")).toHaveLength(1);
  });
});

describe("paginateRows", () => {
  it("returns the expected page window", () => {
    const rows = Array.from({ length: 20 }, (_, i) => ({ id: String(i) }));
    expect(paginateRows(rows, 2, 5)).toHaveLength(5);
    expect(paginateRows(rows, 2, 5)[0].id).toBe("5");
  });
});
