/**
 * RMA Repair draft mapper for the Defective Part workflow.
 */

import {
  buildRmaDraftRequestBase,
  finalizeRmaDraftRequest,
  mapRmaDraftResponseBase,
} from "../rmaDraftMapperShared";

/**
 * Maps Defective Part form data to the RMA Repair draft API request body.
 * @param {Object} formData - `{ rmaProductInformation, rmaCaseType, rmaProblem, rmaRequestor }`
 * @param {string} [_caseType] - Normalized API case type from draftsService
 * @param {Object} [_options] - Optional `{ recordType }` from draftsService
 * @returns {Object} Mapped request body
 */
export const mapRmaRepairDraftRequest = (formData = {}, _caseType, _options = {}) =>
  finalizeRmaDraftRequest(buildRmaDraftRequestBase(formData));

/**
 * Maps an RMA Repair draft API response back into form sections.
 * @param {Object} draftData - Flat RMA draft response
 * @param {Array} [attachments] - Draft attachments
 * @returns {Object} `{ rmaProductInformation, rmaCaseType, rmaProblem, rmaRequestor }`
 */
export const mapRmaRepairDraftResponseToFormData = (draftData, attachments = []) =>
  mapRmaDraftResponseBase(draftData, attachments);
