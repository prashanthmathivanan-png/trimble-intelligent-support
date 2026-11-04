import {
  EMPTY_FIELD_PLACEHOLDER,
  EMPTY_FIELD_PLACEHOLDER_SHORT,
  POLICY_TYPES,
  APPROVAL_REASON_DAYS_THRESHOLD,
  MS_PER_DAY,
} from "../../../../enums/constants";

function normalizeToUTCMidnight(date) {
  date.setUTCHours(0, 0, 0, 0);
}

/**
 * Determines if a serialized product is out of warranty.
 *
 * Check 1 (View Case): policyType from the GET Case API response.
 * Backend sets policyType = null when no warranty exists for serialized products,
 * which caseDataMapper maps to "--". Salesforce may independently set it to
 * "Out Of Warranty". Both indicate OOW for serialized products.
 *
 * Check 2 (Create Case fallback): warrantyStartDate is only available from
 * the Product Details API during case creation, not in the GET Case response.
 * If Check 1 didn't flag OOW (i.e. policyType looks valid), verify the
 * warranty date range is still active.
 */
export function checkWarrantyStatus(productInfo) {
  const {
    policyType,
    warrantyStartDate,
    warrantyEndDate,
    hasExpiredWarranty,
    dateReceived,
    lastConfirmedDateReceived,
    dateReceivedApiCompleted,
    warrantyEvaluated,
  } = productInfo;

  const confirmedDateInput = (lastConfirmedDateReceived || dateReceived || "").trim();
  const confirmedDate = confirmedDateInput ? new Date(confirmedDateInput) : null;
  const hasValidConfirmedDate = confirmedDate && !isNaN(confirmedDate.getTime());

  const hasDateReceivedReevaluation =
    dateReceivedApiCompleted === true &&
    warrantyEvaluated === true &&
    Boolean(hasValidConfirmedDate);

  if (hasExpiredWarranty === true && !hasDateReceivedReevaluation) return true;

  const normalizedPolicyType = String(policyType || "")
    .trim()
    .toLowerCase();
  const outOfWarrantyPolicyType = POLICY_TYPES.OUT_OF_WARRANTY.toLowerCase();

  const isPolicyAbsentOrOOW =
    !policyType ||
    policyType === EMPTY_FIELD_PLACEHOLDER ||
    policyType === EMPTY_FIELD_PLACEHOLDER_SHORT ||
    normalizedPolicyType === "" ||
    normalizedPolicyType === outOfWarrantyPolicyType ||
    normalizedPolicyType.includes(outOfWarrantyPolicyType);

  if (isPolicyAbsentOrOOW) return true;

  if (
    !warrantyEndDate ||
    warrantyEndDate === EMPTY_FIELD_PLACEHOLDER ||
    warrantyEndDate === EMPTY_FIELD_PLACEHOLDER_SHORT
  ) {
    return false;
  }

  const end = new Date(warrantyEndDate);
  if (isNaN(end.getTime())) {
    return false;
  }

  let start = null;
  if (!hasDateReceivedReevaluation) {
    if (
      !warrantyStartDate ||
      warrantyStartDate === EMPTY_FIELD_PLACEHOLDER ||
      warrantyStartDate === EMPTY_FIELD_PLACEHOLDER_SHORT
    ) {
      return false;
    }

    start = new Date(warrantyStartDate);
    if (isNaN(start.getTime())) {
      return false;
    }
  }

  const referenceDate = hasDateReceivedReevaluation ? confirmedDate : new Date();

  if (isNaN(referenceDate.getTime())) {
    // Be conservative for expired flow when date context is invalid.
    return hasExpiredWarranty === true;
  }

  normalizeToUTCMidnight(referenceDate);
  normalizeToUTCMidnight(end);

  if (hasDateReceivedReevaluation) {
    return referenceDate > end;
  }

  normalizeToUTCMidnight(start);

  return !(referenceDate >= start && referenceDate <= end);
}

/**
 * Checks if dateRepaired exceeds the approval threshold.
 * View Case: compares against submittedAt (point-in-time evaluation).
 * Create Case: compares against today.
 */
export function checkDateThreshold(dateRepairedValue, formData) {
  const repairDate = new Date(dateRepairedValue);
  const isCaseView = formData?.isCaseData === true;
  const referenceDate =
    isCaseView && formData?.submittedAt ? new Date(formData.submittedAt) : new Date();

  normalizeToUTCMidnight(repairDate);
  normalizeToUTCMidnight(referenceDate);

  const diffInDays = Math.floor((referenceDate - repairDate) / MS_PER_DAY);
  return diffInDays > APPROVAL_REASON_DAYS_THRESHOLD;
}
