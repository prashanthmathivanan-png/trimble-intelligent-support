/**
 * RMA Upgrade draft mapper.
 * Misshipment-style explicit field set + removeEmptyValues (no Repair-only keys).
 */

import {
  RMA_WORKFLOW_TYPE,
  buildReturnAddressRequestFields,
  mapRmaDraftResponseBase,
  removeEmptyValues,
} from "../rmaDraftMapperShared";
import { CASE_TYPES } from "../../../../enums/caseTypes";

const extractEmail = (contactInfo) => {
  if (!contactInfo) return "";
  const lines = contactInfo.split("\n");
  return lines[0] || "";
};

const getCaseReferenceId = (ref) =>
  typeof ref === "string" ? ref : ref?.caseReference || ref?.id || "";

const normalizeMtpCaseReferences = (caseReferenceNumber) => {
  const raw = caseReferenceNumber || [];
  const list = Array.isArray(raw) ? raw : [raw];
  return list.map(getCaseReferenceId).filter(Boolean);
};

/**
 * Maps Upgrade form data to the draft API request body.
 * @param {Object} formData - `{ rmaProductInformation, rmaCaseType, rmaProblem, rmaRequestor }`
 * @returns {Object} Mapped request body
 */
export const mapRmaUpgradeDraftRequest = (formData = {}, _caseType, _options = {}) => {
  const {
    rmaProductInformation = {},
    rmaCaseType = {},
    rmaProblem = {},
    rmaRequestor = {},
  } = formData;
  const isSerialized = !!rmaProductInformation.isSerialized;
  const partnerReferenceNumber = rmaRequestor.partnerReferenceNumber || "";

  return (
    removeEmptyValues({
      workflowType: RMA_WORKFLOW_TYPE,
      subject: rmaProblem.subject || "",
      description: rmaProblem.failureDescription || rmaProblem.description || "",
      partNumber: rmaProductInformation.partNumber || "",
      serialNumber: isSerialized ? rmaProductInformation.serialNumber || "" : undefined,
      productDescription: rmaProductInformation.productDescription || "",
      contactName: rmaRequestor.contactName || rmaRequestor.contact || "",
      contactDetails: rmaRequestor.contactInfo || "",
      contactEmail: extractEmail(rmaRequestor.contactInfo),
      distributionPartnerDetails: [
        rmaRequestor.distributionPartner,
        rmaRequestor.distributionPartnerInfo,
      ]
        .filter(Boolean)
        .join("\n"),
      distributionPartnerID: rmaRequestor.distributionPartnerAccountId || "",
      partnerCRMCase: partnerReferenceNumber,
      mtpCaseReferences: normalizeMtpCaseReferences(rmaProblem.caseReferenceNumber) || [],
      symptom: rmaProblem.symptom || undefined,
      failure: rmaProblem.failure || undefined,
      isOutOfBoxFailure:
        typeof rmaCaseType.outOfBoxFailure === "boolean" ? rmaCaseType.outOfBoxFailure : undefined,
      ...buildReturnAddressRequestFields(rmaRequestor.returnAddress),
    }) ?? {}
  );
};

/**
 * Maps an RMA Upgrade draft API response back into form sections.
 * @param {Object} draftData - Flat RMA draft response
 * @param {Array} [attachments] - Draft attachments
 * @returns {Object} `{ rmaProductInformation, rmaCaseType, rmaProblem, rmaRequestor }`
 */
export const mapRmaUpgradeDraftResponseToFormData = (draftData, attachments = []) => {
  const base = mapRmaDraftResponseBase(draftData, attachments);
  const outOfBoxFailure =
    typeof draftData?.isOutOfBoxFailure === "boolean"
      ? draftData.isOutOfBoxFailure
      : typeof draftData?.outOfBoxFailure === "boolean"
        ? draftData.outOfBoxFailure
        : typeof base.rmaCaseType?.outOfBoxFailure === "boolean"
          ? base.rmaCaseType.outOfBoxFailure
          : null;

  return {
    rmaProductInformation: {
      ...base.rmaProductInformation,
      resolvedCaseType: CASE_TYPES.RMA_UPGRADE,
      resolvedRequestReasons: [],
    },
    rmaCaseType: {
      ...base.rmaCaseType,
      selectedCaseType: CASE_TYPES.RMA_UPGRADE,
      resolvedCaseType: CASE_TYPES.RMA_UPGRADE,
      outOfBoxFailure,
      baseCaseType: CASE_TYPES.RMA_UPGRADE,
    },
    rmaProblem: {
      subject: base.rmaProblem.subject || "",
      failureDescription: base.rmaProblem.failureDescription || "",
      description: base.rmaProblem.failureDescription || "",
      symptom: base.rmaProblem.symptom || "",
      failure: base.rmaProblem.failure || "",
      caseReferenceNumber: base.rmaProblem.caseReferenceNumber || [],
      files: base.rmaProblem.files || [],
    },
    rmaRequestor: base.rmaRequestor,
  };
};
