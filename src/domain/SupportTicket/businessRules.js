/**
 * Support Ticket — Business Rules Domain Module
 *
 * Single source of truth for all industry/subset/product-visibility rules that
 * span multiple UI sections (BasicInformation, Problem, …). UI sections import
 * pure selectors from here instead of duplicating switch logic.
 *
 * Shapes:
 *   - Predicate selectors: (businessSector) => boolean
 *   - Option selectors:    (businessSector) => Array<{ label, value }>
 *   - Rule constants:      named arrays of industry values that toggle features
 */

import {
  SUPPORT_INDUSTRIES,
  CIVIL_CONSTRUCTION_CORE_APPLICATION_OPTIONS,
  TRIMBLE_ADVANCED_POSITIONING_CORE_APPLICATION_OPTIONS,
  GEOSPATIAL_CORE_APPLICATION_OPTIONS,
  BCFS_CORE_APPLICATION_OPTIONS,
} from "../../enums/supportTicketEnum";

// ---------------------------------------------------------------------------
// Predicate selectors
// ---------------------------------------------------------------------------

/** True when the selected industry is Civil Construction. */
export const isCivilConstruction = (businessSector) =>
  businessSector === SUPPORT_INDUSTRIES.CIVIL_CONSTRUCTION;

/** True when the selected industry is Geospatial. */
export const isGeospatial = (businessSector) => businessSector === SUPPORT_INDUSTRIES.GEOSPATIAL;

/** True when the selected industry is Trimble Advanced Positioning. */
export const isTrimbleAdvancedPositioning = (businessSector) =>
  businessSector === SUPPORT_INDUSTRIES.TRIMBLE_ADVANCED_POSITIONING;

/** True when the selected industry is BCFS. */
export const isBCFS = (businessSector) => businessSector === SUPPORT_INDUSTRIES.BCFS;

// ---------------------------------------------------------------------------
// Option selectors
// ---------------------------------------------------------------------------

const EMPTY_OPTION = { label: "", value: "" };

/**
 * Returns the coreApplication (subset) dropdown options for the given
 * businessSector. Returns an empty array when the industry is unknown or not
 * yet selected (the field should be hidden in that case).
 *
 * @param {string} businessSector
 * @returns {Array<{ label: string, value: string }>}
 */
export const getSubsetOptions = (businessSector) => {
  if (isCivilConstruction(businessSector)) {
    return [EMPTY_OPTION, ...CIVIL_CONSTRUCTION_CORE_APPLICATION_OPTIONS];
  }
  if (isTrimbleAdvancedPositioning(businessSector)) {
    // TAP has exactly one core application — no blank placeholder needed.
    return [...TRIMBLE_ADVANCED_POSITIONING_CORE_APPLICATION_OPTIONS];
  }
  if (isGeospatial(businessSector)) {
    return [EMPTY_OPTION, ...GEOSPATIAL_CORE_APPLICATION_OPTIONS];
  }
  if (isBCFS(businessSector)) {
    return [...BCFS_CORE_APPLICATION_OPTIONS];
  }
  return [];
};

/**
 * When an industry has exactly one valid subset, returns it so the UI can
 * pre-select it automatically (Trimble Advanced Positioning today).
 * Returns `""` when there is no single unambiguous auto-selection.
 *
 * @param {string} businessSector
 * @returns {string}
 */
export const getAutoSubset = (businessSector) => {
  const options = getSubsetOptions(businessSector);
  // Exclude the blank placeholder option when counting.
  const real = options.filter((o) => o.value !== "");
  return real.length === 1 ? real[0].value : "";
};

// ---------------------------------------------------------------------------
// Rule constants — feature-flag arrays for condition matrices
// ---------------------------------------------------------------------------

/**
 * Industries where the Product Search panel (productName / serialNumber /
 * partNumber) should be surfaced in the Problem section.
 */
export const INDUSTRIES_WITH_PRODUCT_SEARCH = [
  SUPPORT_INDUSTRIES.GEOSPATIAL,
  SUPPORT_INDUSTRIES.BCFS,
];

/**
 * Industries where the "Is Licensing Issue?" field should be hidden in the
 * Problem section.
 */
export const INDUSTRIES_WITHOUT_LICENSING_ISSUE = [
  SUPPORT_INDUSTRIES.TRIMBLE_ADVANCED_POSITIONING,
  SUPPORT_INDUSTRIES.GEOSPATIAL,
  SUPPORT_INDUSTRIES.BCFS,
];

/**
 * Fields where the Serial Number field should be validated against product-management before submission.
 */
export const FIELDS_WITH_SERIAL_NUMBER_VALIDATION = [
  "serialNumberOfTheDataCollector",
  "serialNumberOfTheTotalStation",
  "serialNumberOfTheGNSSReceiver",
];
