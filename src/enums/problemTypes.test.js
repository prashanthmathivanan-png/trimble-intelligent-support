import {
  getSerializationType,
  matchesAnyProblemType,
  matchesProblemType,
  PROBLEM_TYPES,
  QUANTITY_REQUIRED_PROBLEM_TYPES,
} from "./problemTypes";

describe("problemTypes", () => {
  it("matches Damaged Shipment by display name and code-like aliases", () => {
    expect(matchesProblemType("Damaged Shipment", PROBLEM_TYPES.DAMAGED_SHIPMENT)).toBe(true);
    expect(matchesProblemType("DamagedShipment", PROBLEM_TYPES.DAMAGED_SHIPMENT)).toBe(true);
    expect(matchesProblemType("Overshipment", PROBLEM_TYPES.DAMAGED_SHIPMENT)).toBe(false);
  });

  it("matches the live API codes and CSV aliases", () => {
    expect(
      matchesProblemType(
        "Delivered to wrong customer / address",
        PROBLEM_TYPES.DELIVERED_TO_WRONG_CUSTOMER
      )
    ).toBe(true);
    expect(
      matchesProblemType("Delived to wrong customer", PROBLEM_TYPES.DELIVERED_TO_WRONG_CUSTOMER)
    ).toBe(true);
    expect(matchesProblemType('Misshipment "wrong part#"', PROBLEM_TYPES.WRONG_PART)).toBe(true);
    expect(
      matchesProblemType('Misshipment "Wrong Serial#"', PROBLEM_TYPES.WRONG_SERIAL_NUMBER)
    ).toBe(true);
    expect(matchesProblemType("Used Part (was shipped to customer)", PROBLEM_TYPES.USED_PART)).toBe(
      true
    );
    expect(
      matchesProblemType(
        "Previous Revision Part (was shipped to customer)",
        PROBLEM_TYPES.PREVIOUS_REVISION_PART
      )
    ).toBe(true);
  });

  it("identifies quantity-required types", () => {
    expect(matchesAnyProblemType("Duplicate shipment", QUANTITY_REQUIRED_PROBLEM_TYPES)).toBe(true);
    expect(
      matchesAnyProblemType("Used Part (was shipped to customer)", QUANTITY_REQUIRED_PROBLEM_TYPES)
    ).toBe(true);
    expect(matchesAnyProblemType("Shipped early", QUANTITY_REQUIRED_PROBLEM_TYPES)).toBe(false);
  });

  it("maps serialization flags to API query values", () => {
    expect(getSerializationType(true)).toBe("serialized");
    expect(getSerializationType(false)).toBe("nonSerialized");
  });
});
