/**
 * Request Reason Enums
 * Centralized constants for all request reasons used across the application
 */

export const REQUEST_REASONS = {
  PART_FAILURE: "Part Failure",
  PREVIOUS_REPAIR: "Previous Repair",
  DISCRETIONARY_REIMBURSEMENT: "Discretionary Reimbursement / Customer Satisfaction",
  SHIPPING_DUTIES_TAXES: "Shipping/Duties/Taxes",
  SURGE: "Surge",
  WEAR_AND_TEAR: "Wear & Tear",
  ENVIRONMENTAL: "Environmental",
  PREVENTIVE_MAINTENANCE: "Preventive Maintenance",
  FIELD_SERVICE: "Field Service",
  ACCIDENTAL_DAMAGE: "Accidental Damage",
  NEW_DEFECTIVE_SERVICE_PART: "New Defective Service Part",
  SERVICE_BULLETIN: "Service Bulletin",
  DISCRETIONARY_APPROVAL_CUSTOMER_SATISFACTION: "Discretionary Approval / Customer Satisfaction",
  WARRANTY_EXCEPTION_DISCRETIONARY_REIMBURSEMENT: "Discretionary Reimbursement",
  WARRANTY_EXCEPTION_CUSTOMER_SATISFACTION: "Customer Satisfaction",
  WARRANTY_EXCEPTION_SERVICE_PROVIDED_WITHIN_WARRANTY: "Service provided within Warranty",
};

// Array of all request reasons for validation purposes
export const ALL_REQUEST_REASONS = Object.values(REQUEST_REASONS);

// Grouped request reasons for common use cases
export const REPAIR_REQUEST_REASONS = [
  REQUEST_REASONS.SURGE,
  REQUEST_REASONS.WEAR_AND_TEAR,
  REQUEST_REASONS.ENVIRONMENTAL,
  REQUEST_REASONS.PREVENTIVE_MAINTENANCE,
];

export const NO_TECHNICIAN_REQUEST_REASONS = [
  REQUEST_REASONS.FIELD_SERVICE,
  REQUEST_REASONS.SHIPPING_DUTIES_TAXES,
];
