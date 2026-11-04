import { CASE_TYPES } from "../../../enums/caseTypes";
import { CASE_ORIGINS, isTicketInteractionDisabled } from "./ticketInteractionUtils";

describe("isTicketInteractionDisabled", () => {
  it("blocks MTP origin for every case type", () => {
    Object.values(CASE_TYPES).forEach((caseType) => {
      expect(isTicketInteractionDisabled(CASE_ORIGINS.MTP, caseType)).toBe(true);
    });
  });

  it("allows TIS origin for warranty claims", () => {
    expect(isTicketInteractionDisabled(CASE_ORIGINS.TIS, CASE_TYPES.DEALER_WARRANTY_CLAIM)).toBe(
      false
    );
  });

  it("allows Atlas origin for warranty claims", () => {
    expect(isTicketInteractionDisabled(CASE_ORIGINS.ATLAS, CASE_TYPES.DEALER_WARRANTY_CLAIM)).toBe(
      false
    );
  });

  it("blocks other origins for warranty claims", () => {
    expect(isTicketInteractionDisabled("Other", CASE_TYPES.DEALER_WARRANTY_CLAIM)).toBe(true);
    expect(isTicketInteractionDisabled("", CASE_TYPES.DEALER_WARRANTY_CLAIM)).toBe(true);
  });

  it("allows non-MTP origins for non-warranty case types", () => {
    const nonWarrantyCaseTypes = Object.values(CASE_TYPES).filter(
      (caseType) => caseType !== CASE_TYPES.DEALER_WARRANTY_CLAIM
    );

    nonWarrantyCaseTypes.forEach((caseType) => {
      expect(isTicketInteractionDisabled(CASE_ORIGINS.TIS, caseType)).toBe(false);
      expect(isTicketInteractionDisabled(CASE_ORIGINS.ATLAS, caseType)).toBe(false);
      expect(isTicketInteractionDisabled("Other", caseType)).toBe(false);
      expect(isTicketInteractionDisabled("", caseType)).toBe(false);
    });
  });
});
