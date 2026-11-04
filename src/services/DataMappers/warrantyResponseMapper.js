/**
 * Warranty Response Mapper
 *
 * Maps warranty API response data to Product Information form state updates.
 */

import { POLICY_TYPES } from "../../enums/constants";

const SUCCESS_MESSAGE = "Eligible for Warranty Claim";
const OUT_OF_WARRANTY_MESSAGE =
  "No active warranty covers this date. Claim will be processed as Out of Warranty.";

/**
 * Maps warranty response payload into Product Information form updates.
 *
 * @param {Object} warrantyData - warranty API response data object (response.data)
 * @param {Object} currentValues - current form values for fallback fields
 * @param {string} dateReceived - evaluated date received value
 * @returns {Object} partial form update
 */
export const mapWarrantyResponseToFormUpdate = (
  warrantyData = {},
  currentValues = {},
  dateReceived = ""
) => {
  const warranties = Array.isArray(warrantyData?.warranties) ? warrantyData.warranties : [];
  const requestReasons = Array.isArray(warrantyData?.requestReasons)
    ? warrantyData.requestReasons
    : [];

  if (warranties.length > 0) {
    const activeWarranty = warranties[0] || {};
    return {
      contractType: activeWarranty.contractType || currentValues.contractType,
      planType: activeWarranty.planType || currentValues.planType,
      policyType: activeWarranty.policyType || currentValues.policyType,
      registrationStatus: activeWarranty.registrationStatus || currentValues.registrationStatus,
      warrantyStartDate: activeWarranty.warrantyStartDate || currentValues.warrantyStartDate,
      warrantyEndDate: activeWarranty.warrantyEndDate || currentValues.warrantyEndDate,
      requestReasons,
      lastConfirmedDateReceived: dateReceived,
      dateReceivedApiCompleted: true,
      warrantyEvaluated: true,
      dateReceivedValidationStatus: "success",
      dateReceivedValidationMessage: SUCCESS_MESSAGE,
    };
  }

  return {
    policyType: POLICY_TYPES.OUT_OF_WARRANTY,
    contractType: "-",
    planType: "-",
    registrationStatus: "-",
    warrantyStartDate: "-",
    warrantyEndDate: "-",
    requestReasons,
    lastConfirmedDateReceived: dateReceived,
    dateReceivedApiCompleted: true,
    warrantyEvaluated: true,
    dateReceivedValidationStatus: "error",
    dateReceivedValidationMessage: OUT_OF_WARRANTY_MESSAGE,
  };
};

export const WARRANTY_RESPONSE_MESSAGES = {
  success: SUCCESS_MESSAGE,
  outOfWarranty: OUT_OF_WARRANTY_MESSAGE,
};
