import { CasesService } from "../../../../../services/CaseManagementServices/casesService";

/**
 * Filter-agnostic existence check for a case by number.
 * Used to gate draft unlock / soft refresh after submit — does not apply dashboard filters.
 *
 * @param {string} caseNumber
 * @returns {Promise<{ found: boolean }>}
 */
export const findCaseByNumber = async (caseNumber) => {
  if (!caseNumber) {
    return { found: false };
  }

  try {
    await CasesService.getCaseById(caseNumber);
    return { found: true };
  } catch {
    return { found: false };
  }
};
