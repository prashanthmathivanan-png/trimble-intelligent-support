export const DRAFT_LIMIT = 25;

export const EMPTY_FIELD_PLACEHOLDER = "--";
export const EMPTY_FIELD_PLACEHOLDER_SHORT = "-";

export const POLICY_TYPES = {
  OUT_OF_WARRANTY: "Out Of Warranty",
  FACTORY_WARRANTY: "Factory Warranty",
  TRIMBLE_PROTECTION_PLAN: "Trimble Protection Plan",
  TECH_ASSURANCE: "Tech Assurance",
};

export const APPROVAL_REASON_DAYS_THRESHOLD = 60;

export const MS_PER_DAY = 1000 * 60 * 60 * 24;

export const INLINE_ADDRESS_REQUIRED_FIELDS = ["addressLine1", "city", "countryName"];

/** Salesforce field length limits for return (Account Site) addresses. */
export const RETURN_ADDRESS_FIELD_LIMITS = {
  addressId: 20,
  fchPartyId: 100,
  fchPartySiteId: 100,
  isActive: 255,
  recipientName: 80,
  addressLine1: 240,
  addressLine2: 240,
  city: 40,
  state: 255,
  countryName: 255,
  postalCode: 20,
};
