import {
  mapRmaDraftResponseBase,
  RMA_WORKFLOW_TYPE,
  removeEmptyValues,
} from "../rmaDraftMapperShared";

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

const parseQuantity = (value) => {
  const parsed = Number.parseInt(value, 10);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : undefined;
};

/**
 * Maps Misshipment form data to the draft API request body.
 * @param {Object} formData - `{ rmaProductInformation, rmaCaseType, rmaProblem, rmaRequestor }`
 * @returns {Object} Mapped request body
 */
export const mapRmaMisshipmentDraftRequest = (formData = {}, _caseType, _options = {}) => {
  const { rmaProductInformation = {}, rmaProblem = {}, rmaRequestor = {} } = formData;
  const isSerialized = !!rmaProductInformation.isSerialized;
  const partnerReferenceNumber = rmaRequestor.partnerReferenceNumber || "";

  return (
    removeEmptyValues({
      workflowType: RMA_WORKFLOW_TYPE,
      subject: rmaProblem.subject || "",
      description: rmaProblem.description || rmaProblem.failureDescription || "",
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
      problemType: rmaProblem.problemType || undefined,
      deliveryShipNumber: rmaProblem.deliveryShipNumber || undefined,
      quantity: !isSerialized ? parseQuantity(rmaProblem.quantity) : undefined,
      salesOrderNumber: !isSerialized
        ? rmaProductInformation.salesOrderNumber || undefined
        : undefined,
    }) ?? {}
  );
};

/**
 * Maps an RMA Misshipment draft API response back into form sections.
 * @param {Object} draftData - Flat RMA draft response
 * @param {Array} [attachments] - Draft attachments
 * @returns {Object} `{ rmaProductInformation, rmaCaseType, rmaProblem, rmaRequestor }`
 */
export const mapRmaMisshipmentDraftResponseToFormData = (draftData, attachments = []) => {
  const mapped = mapRmaDraftResponseBase(draftData, attachments);

  mapped.rmaCaseType = {
    selectedCaseType: draftData?.caseType || draftData?.recordType || "",
    resolvedCaseType: draftData?.caseType || draftData?.recordType || "",
    outOfBoxFailure: null,
  };

  mapped.rmaProblem = {
    ...mapped.rmaProblem,
    problemType: draftData?.problemType || draftData?.problemTypeCode || "",
    description: draftData?.description || "",
    deliveryShipNumber: draftData?.deliveryShipNumber || "",
    quantity: draftData?.quantity ?? "1",
    requestReason: "",
    symptom: "",
    failure: "",
    stepsTakenToVerifyFailure: "",
    reasonForApprovalRequest: "",
    approverName: "",
    bulletinDescription: "",
    serviceBulletins: [],
  };

  mapped.rmaProductInformation = {
    ...mapped.rmaProductInformation,
    resolvedCaseType: draftData?.caseType || draftData?.recordType || "",
  };

  mapped.rmaRequestor = {
    ...mapped.rmaRequestor,
    returnAddress: {},
  };

  return mapped;
};
