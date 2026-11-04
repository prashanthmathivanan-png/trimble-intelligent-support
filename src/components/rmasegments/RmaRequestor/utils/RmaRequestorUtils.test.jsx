import {
  buildReturnAddressSelection,
  formatReturnAddressInfo,
  getSavedReturnAddressState,
  isReturnAddressValid,
} from "./RmaRequestorUtils";

describe("RmaRequestorUtils return address helpers", () => {
  const manualSelection = buildReturnAddressSelection({
    recipientName: "Acme Dealer",
    addressLine1: "123 Main St",
    city: "Denver",
    state: "CO",
    countryName: "USA",
    postalCode: "80202",
    addressId: "",
  });

  it("formats return address info across multiple lines", () => {
    expect(formatReturnAddressInfo(manualSelection)).toBe(
      "Acme Dealer\n123 Main St\nDenver, CO\n80202\nUSA"
    );
  });

  it("builds return address selection with empty addressId for manual addresses", () => {
    expect(buildReturnAddressSelection(manualSelection)).toEqual(
      expect.objectContaining({
        addressId: "",
        recipientName: "Acme Dealer",
        saveToAccountProfile: false,
      })
    );
  });

  it("validates manual addresses without addressId", () => {
    expect(
      isReturnAddressValid({
        returnAddress: "New Address",
        returnAddressInfo: formatReturnAddressInfo(manualSelection),
        returnAddressSelection: manualSelection,
        returnAddressSource: "manual",
      })
    ).toBe(true);
  });

  it("rejects manual addresses missing required fields", () => {
    const incompleteSelection = buildReturnAddressSelection({
      addressLine1: "123 Main St",
      city: "Denver",
    });

    expect(
      isReturnAddressValid({
        returnAddress: "New Address",
        returnAddressInfo: formatReturnAddressInfo(incompleteSelection),
        returnAddressSelection: incompleteSelection,
        returnAddressSource: "manual",
      })
    ).toBe(false);
  });

  it("requires addressId for API-selected addresses", () => {
    expect(
      isReturnAddressValid({
        returnAddress: "Warehouse",
        returnAddressInfo: "123 Main St",
        returnAddressSelection: { addressId: "addr-1" },
        returnAddressSource: "api",
      })
    ).toBe(true);

    expect(
      isReturnAddressValid({
        returnAddress: "Warehouse",
        returnAddressInfo: "123 Main St",
        returnAddressSelection: {},
        returnAddressSource: "api",
      })
    ).toBe(false);
  });

  it("cancel from API-selected state restores display and source fields", () => {
    const apiSelection = buildReturnAddressSelection({
      addressId: "addr-1",
      recipientName: "Warehouse",
      addressLine1: "123 Main St",
      city: "Denver",
      state: "CO",
      countryName: "USA",
      postalCode: "80202",
    });

    const draft = { ...apiSelection };

    const restoredAddress = draft.recipientName || "";
    const restoredInfo = formatReturnAddressInfo(draft);

    expect(restoredAddress).toBe("Warehouse");
    expect(restoredInfo).toBe("Warehouse\n123 Main St\nDenver, CO\n80202\nUSA");
    expect(draft.addressId).toBe("addr-1");
  });

  describe("getSavedReturnAddressState", () => {
    it("hydrates manual return address display fields", () => {
      expect(getSavedReturnAddressState(manualSelection)).toEqual({
        returnAddress: "New Address",
        returnAddressInfo: formatReturnAddressInfo(manualSelection),
        returnAddressSelection: manualSelection,
        returnAddressUiMode: "savedManual",
        returnAddressSource: "manual",
        returnAddressFormDraft: {},
      });
    });

    it("hydrates existing-site return address display fields", () => {
      const apiAddress = {
        addressId: "addr-1",
        recipientName: "Warehouse",
        addressLine1: "123 Main St",
        city: "Denver",
        state: "CO",
        countryName: "USA",
        postalCode: "80202",
      };

      expect(getSavedReturnAddressState(apiAddress)).toEqual({
        returnAddress: "Warehouse",
        returnAddressInfo: formatReturnAddressInfo(buildReturnAddressSelection(apiAddress)),
        returnAddressSelection: buildReturnAddressSelection(apiAddress),
        returnAddressUiMode: "search",
        returnAddressSource: "api",
        returnAddressFormDraft: {},
      });
    });

    it("returns empty return address state when no address is saved", () => {
      expect(getSavedReturnAddressState()).toEqual({
        returnAddress: "",
        returnAddressInfo: "",
        returnAddressSelection: {},
        returnAddressUiMode: "search",
        returnAddressSource: "none",
        returnAddressFormDraft: {},
      });
    });
  });
});
