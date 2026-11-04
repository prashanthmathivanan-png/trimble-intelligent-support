/**
 * Shared RMA Defective Part draft mapping utilities.
 *
 * Used by Repair and Replacement draft mappers for the same four-section form
 * (`rmaProductInformation`, `rmaCaseType`, `rmaProblem`, `rmaRequestor`).
 */

export const RMA_WORKFLOW_TYPE = "Return Material Authorization";

const extractEmail = (contactInfo) => {
  if (!contactInfo) return "";
  const lines = contactInfo.split("\n");
  return lines[0] || "";
};

/**
 * Maps a single RMA service bulletin from API wire fields into the table row
 * shape expected by the RMA problem-description section.
 * RMA Repair/Replacement supports only one service bulletin.
 * @param {Object} data - API data containing service bulletin fields
 * @returns {Array} Zero or one service bulletin table row
 */
export const mapSingleServiceBulletin = (data = {}) => {
  const id = data.serviceBulletinExternalId || data.serviceBulletinIds?.[0];
  if (!id) return [];

  return [
    {
      id,
      serviceBulletinNumber: id,
      bulletinOverview: data.serviceBulletinOverview || "",
    },
  ];
};

export const removeEmptyValues = (obj) => {
  if (obj === null || obj === undefined) return undefined;
  if (typeof obj === "string") return obj.trim() || undefined;

  if (Array.isArray(obj)) {
    const filtered = obj
      .map(removeEmptyValues)
      .filter(
        (item) =>
          item !== undefined && !(typeof item === "object" && Object.keys(item).length === 0)
      );
    return filtered.length > 0 ? filtered : undefined;
  }

  if (typeof obj === "object") {
    const cleaned = Object.entries(obj).reduce((acc, [key, value]) => {
      const cleanedValue = removeEmptyValues(value);
      if (cleanedValue !== undefined) acc[key] = cleanedValue;
      return acc;
    }, {});
    return Object.keys(cleaned).length > 0 ? cleaned : undefined;
  }

  return obj;
};

const getCaseReferenceId = (ref) =>
  typeof ref === "string" ? ref : ref?.caseReference || ref?.id || "";

const normalizeMtpCaseReferences = (caseReferenceNumber) => {
  const raw = caseReferenceNumber || [];
  const list = Array.isArray(raw) ? raw : [raw];
  return list.map(getCaseReferenceId).filter(Boolean);
};

const hasManualAddressContent = (returnAddress = {}) =>
  Boolean(
    returnAddress.recipientName ||
    returnAddress.addressLine1 ||
    returnAddress.city ||
    returnAddress.state ||
    returnAddress.countryName ||
    returnAddress.postalCode
  );

const buildReturnAddressFromLocationText = (returnToLocationText = "") => {
  const text = returnToLocationText.trim();
  if (!text || text === "-") {
    return null;
  }

  return {
    returnAddress: {
      recipientName: "",
      addressLine1: text,
      addressLine2: "",
      city: "",
      state: "",
      countryName: "",
      postalCode: "",
      saveToAccountProfile: false,
    },
  };
};

const readOutOfBoxFailure = (draftData = {}) => {
  if (typeof draftData.isOutOfBoxFailure === "boolean") return draftData.isOutOfBoxFailure;
  if (typeof draftData.outOfBoxFailure === "boolean") return draftData.outOfBoxFailure;
  return null;
};

const mapReturnAddressToWire = (returnAddress = {}) => ({
  recipientName: returnAddress.recipientName || "",
  addressLine1: returnAddress.addressLine1 || "",
  addressLine2: returnAddress.addressLine2 || "",
  city: returnAddress.city || "",
  state: returnAddress.state || "",
  countryName: returnAddress.countryName || "",
  postalCode: returnAddress.postalCode || "",
  saveToAccountProfile: returnAddress.saveToAccountProfile || false,
});

export const buildReturnAddressRequestFields = (returnAddress = {}) => {
  const hasExistingSite = Boolean(returnAddress.addressId);
  const hasManualContent = hasManualAddressContent(returnAddress);

  if (!hasExistingSite && !hasManualContent) {
    return {};
  }

  const fields = { returnAddress: mapReturnAddressToWire(returnAddress) };

  if (hasExistingSite) {
    fields.returnAddressId = returnAddress.addressId;
  }

  return fields;
};

/**
 * Rebuilds the RmaRequestor return-address UI state from the wire contract.
 * @param {Object} draftData - Flat RMA draft response
 * @returns {Object} `{ returnAddress }` shaped for `formData.rmaRequestor`
 */
export const buildReturnAddressResponseState = (draftData = {}) => {
  const addr = draftData.returnAddress;
  const topLevelAddressId = draftData.returnAddressId || "";
  const hasAddrObject = addr && typeof addr === "object";
  const nestedAddressId = hasAddrObject ? addr.addressId || "" : "";
  const hasManualContent = hasAddrObject && hasManualAddressContent(addr);
  const isEmptyPlaceholder = hasAddrObject && !nestedAddressId && !hasManualContent;

  if (hasAddrObject && !isEmptyPlaceholder) {
    return {
      returnAddress: {
        addressId: nestedAddressId || topLevelAddressId,
        recipientName: addr.recipientName || addr.name || "Address for return",
        addressLine1: addr.addressLine1 || "",
        addressLine2: addr.addressLine2 || "",
        city: addr.city || "",
        state: addr.state || "",
        countryName: addr.countryName || addr.country || "",
        postalCode: addr.postalCode || "",
        saveToAccountProfile: addr.saveToAccountProfile || false,
      },
    };
  }

  if (topLevelAddressId) {
    return { returnAddress: { addressId: topLevelAddressId } };
  }

  if (
    draftData.returnAddressSource === "existingSite" &&
    draftData.selectedSiteAddressSalesforceId
  ) {
    return { returnAddress: { addressId: draftData.selectedSiteAddressSalesforceId } };
  }

  if (draftData.returnAddressSource === "manual" && draftData.manualReturnAddress) {
    const manual = draftData.manualReturnAddress;
    return {
      returnAddress: {
        recipientName: manual.name || manual.recipientName || "",
        addressLine1: manual.addressLine1 || "",
        addressLine2: manual.addressLine2 || "",
        city: manual.city || "",
        state: manual.state || "",
        countryName: manual.countryName || manual.country || "",
        postalCode: manual.postalCode || "",
        saveToAccountProfile: manual.saveToAccountProfile || false,
      },
    };
  }

  const locationTextFallback = buildReturnAddressFromLocationText(draftData.returnToLocationText);
  if (locationTextFallback) {
    return locationTextFallback;
  }

  return { returnAddress: {} };
};

/**
 * Builds the shared Defective Part draft request fields for Repair and Replacement.
 * @param {Object} formData - `{ rmaProductInformation, rmaCaseType, rmaProblem, rmaRequestor }`
 * @returns {Object} Request body fields before type-specific extras and empty-value stripping
 */
export const buildRmaDraftRequestBase = (formData = {}) => {
  const {
    rmaProductInformation = {},
    rmaCaseType = {},
    rmaProblem = {},
    rmaRequestor = {},
  } = formData;

  const isSerialized = !!rmaProductInformation.isSerialized;
  const partnerReferenceNumber = rmaRequestor.partnerReferenceNumber || "";
  const selectedBulletin = rmaProblem.serviceBulletins?.[0];
  const serviceBulletinExternalId =
    selectedBulletin?.serviceBulletinNumber || selectedBulletin?.id || undefined;

  return {
    workflowType: RMA_WORKFLOW_TYPE,
    subject: rmaProblem.subject || "",
    description: rmaProblem.failureDescription || "",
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

    failureCategory: rmaProblem.requestReason || "",
    serialNumberForAssociatedPart: rmaProblem.serialNumberForAssociatedPart || undefined,
    symptom: rmaProblem.symptom || "",
    failure: rmaProblem.failure || "",
    isOutOfBoxFailure:
      typeof rmaCaseType.outOfBoxFailure === "boolean" ? rmaCaseType.outOfBoxFailure : undefined,
    stepsTakenToVerifyFailure: rmaProblem.stepsTakenToVerifyFailure || undefined,

    approvalExceptionReason: rmaProblem.reasonForApprovalRequest || undefined,
    approverName: rmaProblem.approverName || undefined,
    serviceBulletinExternalId,
    salesOrderNumber: !isSerialized
      ? rmaProductInformation.salesOrderNumber || undefined
      : undefined,
    applicableFailureCategories: rmaProductInformation.resolvedRequestReasons?.length
      ? rmaProductInformation.resolvedRequestReasons
      : undefined,

    ...buildReturnAddressRequestFields(rmaRequestor.returnAddress),
  };
};

/**
 * Merges base request fields with type-specific extras and strips empty values.
 * @param {Object} base - Shared request fields
 * @param {Object} [extras] - Record-type-specific fields
 * @returns {Object} Final wire payload
 */
export const finalizeRmaDraftRequest = (base, extras = {}) =>
  removeEmptyValues({ ...base, ...extras }) ?? {};

/**
 * Maps the flat RMA draft API response into the four shared form sections.
 * @param {Object} draftData - Flat RMA draft response
 * @param {Array} [attachments] - Draft attachments
 * @param {Object} [options]
 * @param {Object} [options.rmaProductInformationExtras] - Replace/Repair-specific product fields
 * @returns {Object} `{ rmaProductInformation, rmaCaseType, rmaProblem, rmaRequestor }`
 */
export const mapRmaDraftResponseBase = (draftData, attachments = [], options = {}) => {
  const { rmaProductInformationExtras = {} } = options;

  if (!draftData) {
    return { rmaProductInformation: {}, rmaCaseType: {}, rmaProblem: {}, rmaRequestor: {} };
  }

  const mtpCaseReferences =
    draftData.mtpCaseReferences ||
    draftData.caseReferenceNumbers ||
    (Array.isArray(draftData.caseReferenceNumber)
      ? draftData.caseReferenceNumber
      : draftData.caseReferenceNumber
        ? [draftData.caseReferenceNumber]
        : []);

  return {
    rmaProductInformation: {
      serialNumber: draftData.serialNumber || "",
      partNumber: draftData.partNumber || "",
      salesOrderNumber: draftData.salesOrderNumber || "",
      productDescription: draftData.productDescription || "",
      // Preserve the saved failure categories so the request-reason dropdown has
      // options immediately, before the product-details refetch resolves them.
      resolvedRequestReasons: draftData.applicableFailureCategories?.length
        ? draftData.applicableFailureCategories
        : undefined,
      pendingRefetch: true,
      ...rmaProductInformationExtras,
    },

    rmaCaseType: {
      outOfBoxFailure: readOutOfBoxFailure(draftData),
      resolvedCaseType: draftData.caseType || "",
    },

    rmaProblem: {
      requestReason: draftData.failureCategory || draftData.requestReason || "",
      serialNumberForAssociatedPart: draftData.serialNumberForAssociatedPart || "",
      subject: draftData.subject || "",
      failureDescription: draftData.description || "",
      symptom: draftData.symptom || "",
      failure: draftData.failure || "",
      stepsTakenToVerifyFailure: draftData.stepsTakenToVerifyFailure || "",
      reasonForApprovalRequest:
        draftData.approvalExceptionReason || draftData.reasonForApprovalRequest || "",
      approverName: draftData.approverName || "",
      bulletinDescription: draftData.otherServiceBulletins || draftData.bulletinDescription || "",
      serviceBulletins: mapSingleServiceBulletin(draftData),
      caseReferenceNumber: mtpCaseReferences,
      files: (attachments || [])
        .filter((attachment) => attachment.meta?.section === "rmaProblem")
        .map((attachment) => ({
          attachmentId: attachment.attachmentId || "",
          fileName: attachment.fileName || "",
          contentType: attachment.contentType || "",
          syncStatus: attachment.syncStatus || "",
          syncError: attachment.syncError || null,
          meta: attachment.meta || {},
        })),
    },

    rmaRequestor: {
      contact: draftData.contactName || draftData.contactExternalId || "",
      contactInfo: draftData.contactDetails || draftData.contactEmail || "",
      distributionPartner:
        draftData.distributionPartnerName ||
        (draftData.distributionPartnerDetails
          ? draftData.distributionPartnerDetails.split("\n")[0].trim()
          : ""),
      distributionPartnerAccountId:
        draftData.distributionPartnerID || draftData.distributionPartnerId || "",
      distributionPartnerInfo: draftData.distributionPartnerDetails
        ? draftData.distributionPartnerDetails.split("\n").slice(1).join("\n").trim()
        : "",
      partnerReferenceNumber: draftData.partnerReferenceNumber || draftData.partnerCRMCase || "",
      ...buildReturnAddressResponseState(draftData),
    },
  };
};
