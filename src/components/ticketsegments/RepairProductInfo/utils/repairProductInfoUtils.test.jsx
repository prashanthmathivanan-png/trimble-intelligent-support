import { describe, it, expect } from "vitest";
import { buildRepairProductFieldUpdates } from "./repairProductInfoUtils";

const createParams = (overrides = {}) => ({
  partNumberOptions: [],
  formValues: { serialNumber: "SN-1", partNumber: "PN-1" },
  showDetailsAndWarranty: true,
  isServicePartFlow: false,
  disabledFields: { partNumber: false },
  loadingStates: { serialNumber: false, partNumber: false },
  handleInputChange: () => {},
  handleSerialNumberSearch: () => {},
  handlePartNumberSearch: () => {},
  ...overrides,
});

describe("buildRepairProductFieldUpdates", () => {
  it("searches serial suggestions while typing and commits on Enter", () => {
    const updates = buildRepairProductFieldUpdates(
      createParams({
        serialTypeahead: {
          items: [{ label: "SN-1", value: "SN-1::0" }],
          status: "ready",
          enterLockRef: { current: false },
        },
      })
    );
    const field = { id: "serialNumber" };

    updates.serialNumber(field);

    expect(field["debounce-ms"]).toBe(0);
    expect(field.items).toEqual([{ label: "SN-1", value: "SN-1::0" }]);
    expect(field.onItemSelect).toBeTypeOf("function");
    expect(field.onEnterClick).toBeTypeOf("function");
  });

  it("uses the combined part number label", () => {
    const updates = buildRepairProductFieldUpdates(createParams());
    const field = { id: "partNumber" };

    updates.partNumber(field);

    expect(field.label).toBe("Part Number/Service Part Number");
  });

  it("shows salesOrder for serialized non-service-part flow", () => {
    const updates = buildRepairProductFieldUpdates(
      createParams({
        isServicePartFlow: false,
        formValues: { serialNumber: "SN-1", partNumber: "PN-1" },
      })
    );
    const field = { id: "salesOrder", showWhen: true };

    updates.salesOrder(field);

    expect(field.showWhen).toBe(true);
  });

  it("hides salesOrder for non-serialized products", () => {
    const updates = buildRepairProductFieldUpdates(
      createParams({
        isServicePartFlow: false,
        formValues: { serialNumber: "", partNumber: "PN-1" },
      })
    );
    const field = { id: "salesOrder", showWhen: true };

    updates.salesOrder(field);

    expect(field.showWhen).toBe(false);
  });

  it("hides salesOrder for service-part flow", () => {
    const updates = buildRepairProductFieldUpdates(createParams({ isServicePartFlow: true }));
    const field = { id: "salesOrder", showWhen: true };

    updates.salesOrder(field);

    expect(field.showWhen).toBe(false);
  });
});
