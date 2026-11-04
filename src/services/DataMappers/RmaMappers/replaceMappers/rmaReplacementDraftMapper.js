/**
 * RMA Replacement draft mapper for the Defective Part workflow.
 */

import {
  buildRmaDraftRequestBase,
  finalizeRmaDraftRequest,
  mapRmaDraftResponseBase,
} from "../rmaDraftMapperShared";

const parseQuantity = (value) => {
  const parsed = parseFloat(value);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : undefined;
};

/**
 * Maps Defective Part form data to the RMA Replacement draft API request body.
 * @param {Object} formData - `{ rmaProductInformation, rmaCaseType, rmaProblem, rmaRequestor }`
 * @param {string} [_caseType] - Normalized API case type from draftsService
 * @param {Object} [_options] - Optional `{ recordType }` from draftsService
 * @returns {Object} Mapped request body
 */
export const mapRmaReplacementDraftRequest = (formData = {}, _caseType, _options = {}) => {
  const { rmaProductInformation = {}, rmaProblem = {} } = formData;
  const isSerialized = !!rmaProductInformation.isSerialized;

  return finalizeRmaDraftRequest(buildRmaDraftRequestBase(formData), {
    quantity: !isSerialized ? parseQuantity(rmaProblem.quantity) : undefined,
  });
};

/**
 * Maps an RMA Replacement draft API response back into form sections.
 * @param {Object} draftData - Flat RMA draft response
 * @param {Array} [attachments] - Draft attachments
 * @returns {Object} `{ rmaProductInformation, rmaCaseType, rmaProblem, rmaRequestor }`
 */
export const mapRmaReplacementDraftResponseToFormData = (draftData, attachments = []) => {
  const base = mapRmaDraftResponseBase(draftData, attachments);

  return {
    ...base,
    rmaProblem: {
      ...base.rmaProblem,
      quantity: draftData?.quantity ?? "",
    },
  };
};
