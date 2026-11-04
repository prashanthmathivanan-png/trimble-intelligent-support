import { describe, it, expect } from "vitest";
import {
  getRmaChargesTableColumns,
  getRmaLaborTableColumns,
  getRmaPartsTableColumns,
} from "./rmaExpensesTableConfig";

describe("rmaExpensesTableConfig", () => {
  it("should define the RMA service part columns", () => {
    const headers = getRmaPartsTableColumns("USD").map((column) => column.header);

    expect(headers).toEqual([
      "Part Number",
      "Part Description",
      "Qty",
      "Price",
      "Ext. Price",
      "Under Warranty",
      "Type",
    ]);
  });

  it("should define the RMA labor columns", () => {
    const headers = getRmaLaborTableColumns("USD").map((column) => column.header);

    expect(headers).toEqual(["Labor Hrs", "Labor Charge Per Hr", "Warranty", "Total Labor Cost"]);
  });

  it("should define the RMA other expense columns", () => {
    const headers = getRmaChargesTableColumns("USD").map((column) => column.header);

    expect(headers).toEqual(["Type", "Total"]);
  });

  it("should format warranty labels for display", () => {
    const warrantyColumn = getRmaPartsTableColumns("USD").find(
      (column) => column.accessor === "isWarrantable"
    );

    expect(warrantyColumn.render(true)).toBe("Yes");
    expect(warrantyColumn.render(false)).toBe("No");
    expect(warrantyColumn.render(null)).toBe("-");
  });
});
