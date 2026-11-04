import { describe, it, expect } from "vitest";
import { getReturnAddressFieldErrors, isManualReturnAddressValid } from "./returnAddressValidation";
import { RETURN_ADDRESS_FIELD_LIMITS } from "../../enums/constants";

describe("returnAddressValidation", () => {
  const minimalValidAddress = {
    addressLine1: "123 Main St",
    city: "Denver",
    countryName: "USA",
  };

  it("requires address line 1, city, and country name", () => {
    expect(getReturnAddressFieldErrors({})).toEqual({
      addressLine1: "This field is required",
      city: "This field is required",
      countryName: "This field is required",
    });
    expect(isManualReturnAddressValid({})).toBe(false);
  });

  it("accepts a minimal valid manual address without optional fields", () => {
    expect(getReturnAddressFieldErrors(minimalValidAddress)).toEqual({});
    expect(isManualReturnAddressValid(minimalValidAddress)).toBe(true);
  });

  it("flags values that exceed Salesforce field limits", () => {
    const overLimitAddress = {
      ...minimalValidAddress,
      city: "x".repeat(RETURN_ADDRESS_FIELD_LIMITS.city + 1),
    };

    expect(getReturnAddressFieldErrors(overLimitAddress)).toEqual({
      city: `Maximum ${RETURN_ADDRESS_FIELD_LIMITS.city} characters`,
    });
    expect(isManualReturnAddressValid(overLimitAddress)).toBe(false);
  });
});
