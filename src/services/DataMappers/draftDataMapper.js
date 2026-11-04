/**
 * Draft Data Mapper
 *
 * Maps the warranty claim formData structure to the API request body format
 */

/**
 * Extract email from contact info string
 * Format: "email\nphone"
 * @param {string} contactInfo - Contact info string
 * @returns {string} Extracted email
 */
const extractEmail = (contactInfo) => {
  if (!contactInfo) return "";
  const lines = contactInfo.split("\n");
  return lines[0] || "";
};

/**
 * Normalizes any partReturn/returnPart representation to a boolean.
 * Returns null for unset / "N/A" so intent isn't lost on save.
 * Accepts: boolean, "Yes"/"No", "Y"/"N", "true"/"false" (case-insensitive).
 */
export const toReturnPartBoolean = (value) => {
  if (value === null || value === undefined || value === "") return null;
  if (typeof value === "boolean") return value;
  const v = String(value).trim().toLowerCase();
  if (["yes", "y", "true"].includes(v)) return true;
  if (["no", "n", "false"].includes(v)) return false;
  return null; // covers "n/a" and any unexpected value
};

/**
 * Normalizes to UI label. null/unset -> "N/A".
 */
export const toReturnPartLabel = (value) => {
  const bool = toReturnPartBoolean(value);
  if (bool === null) return "N/A";
  return bool ? "Yes" : "No";
};

/**
 * Splits service bulletins into two arrays: primary and secondary
 * The first is a string (primary bulletin number or "").
 * The second is an array of secondary bulletin numbers.
 * @param {Array} serviceBulletins - Service bulletins
 * @returns {Array} [primary: string, secondary: array]
 */
const splitServiceBulletins = (serviceBulletins = []) => {
  if (!Array.isArray(serviceBulletins) || serviceBulletins.length === 0) {
    return ["", []];
  }
  const [first, ...rest] = serviceBulletins;
  return [
    first && first.serviceBulletinNumber ? first.serviceBulletinNumber : "",
    rest.map((bulletin) => bulletin.serviceBulletinNumber).filter(Boolean),
  ];
};

/**
 * Combines service bulletins into a single array
 * @param {string} primaryServiceBulletin - Primary service bulletin
 * @param {Array} otherServiceBulletins - Array of other service bulletins
 * @returns {Array} Combined array of service bulletins
 */
const combineServiceBulletins = (primaryServiceBulletin, otherServiceBulletins) => {
  const secondary = (otherServiceBulletins || []).filter(Boolean);
  if (!primaryServiceBulletin) return secondary;
  return [primaryServiceBulletin, ...secondary];
};

/**
 * Recursively removes empty values from an object
 * @param {*} obj - Object to clean
 * @returns {*} Cleaned object with only non-empty values
 */
const removeEmptyValues = (obj) => {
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

/**
 * Maps formData.expenses.partsTable to serviceParts array
 * @param {Array} partsTable - Parts table from expenses
 * @param {string} currencyIsoCode - Currency code
 * @returns {Array} Mapped service parts
 */
const mapServiceParts = (accountRates = {}, partsTable = [], currencyIsoCode = "USD") => {
  if (!partsTable?.length) return [];

  return partsTable.map((part) => ({
    partNumber: part.partNumber || "",
    price: parseFloat(part.unitPrice) || 0,
    quantity: parseFloat(part.quantity) || 0,
    totalPartCost: parseFloat(part.totalPartCost) || parseFloat(part.requestedTotalAmount) || 0,
    currencyIsoCode,
    additionalReimbursement: parseFloat(accountRates?.reimbursementRate) || 0,
    returnPart: toReturnPartBoolean(part.partReturn),
    // TODO: Update this once the API is updated
    // labourHours: parseFloat(part.labourHours) || 0,
    missingPrice: !part.unitPrice,
    isPartRecentlyPurchased: part.isPartRecentlyPurchased || false,
    apiPrice: parseFloat(part.unitPrice) || 0,
    apiMessage: part.apiMessage || "",
    partDescription: part.partDescription || "",
    partType: part.partType || "",
    reqAmt: parseFloat(part.requestedTotalAmount) || 0,
    ...(part.isWarrantable !== undefined && {
      isWarrantable: part.isWarrantable,
    }),
  }));
};

/**
 * Maps formData.expenses.laborTable to labor array (for new API format)
 * @param {Array} laborTable - Labor table from expenses
 * @param {Object} accountRates - Account rates object
 * @returns {Array} Mapped labor array
 */
const mapLaborArray = (laborTable = [], accountRates = {}) => {
  if (!laborTable?.length) return [];
  // todo: update this once the API is updated
  const labor = laborTable?.[0];
  if (!labor?.actualLabourHours && !labor?.requestedLabourHours && !labor?.adjustedAmount) {
    return {};
  }

  return laborTable
    .filter(
      (labor) =>
        labor?.actualLabourHours ||
        labor?.requestedLabourHours ||
        labor?.adjustedAmount ||
        labor?.labourChargePerHour
    )
    .map((labor) => ({
      hours: parseFloat(labor.requestedLabourHours) || 0,
      rate: parseFloat(labor.labourChargePerHour) || 0,
      totalLaborCost:
        (parseFloat(labor.requestedLabourHours) || 0) *
        (parseFloat(labor.labourChargePerHour) || 0),
      requestedHours: parseFloat(labor.requestedLabourHours) || 0,
      currencyIsoCode: accountRates?.currency || "",
      ...(labor.isWarrantable !== undefined && {
        isWarrantable: labor.isWarrantable,
      }),
    }));
};

/**
 * Maps formData.expenses.chargesTable to otherCosts array
 * @param {Array} chargesTable - Charges table from expenses
 * @param {string} currencyIsoCode - Currency code
 * @returns {Array} Mapped other costs
 */
const mapOtherCosts = (chargesTable = [], currencyIsoCode = "USD") => {
  if (!chargesTable?.length) return [];

  return chargesTable.map((charge) => ({
    costCategoryType: charge.expenseType || "",
    amountPerUnit: parseFloat(charge.price) || 0,
    unitUsage: parseFloat(charge.quantity) || 1,
    amount: parseFloat(charge.total) || parseFloat(charge.price) || 0,
    currencyIsoCode,
    uOM: charge.uom || "",
    ...(charge.isWarrantable !== undefined && {
      isWarrantable: charge.isWarrantable,
    }),
  }));
};

/**
 * Maps formData to the API request body format
 * @param {Object} formData - Form data from warranty claim machine
 * @returns {Object} Mapped request body
 */
export const mapFormDataToDraftRequest = (formData) => {
  const sanitizeObject = (obj) => {
    if (!obj || typeof obj !== "object") return obj;

    const sanitized = {};
    for (const [key, value] of Object.entries(obj)) {
      if (value === "-") {
        sanitized[key] = "";
      } else if (typeof value === "object" && value !== null && !Array.isArray(value)) {
        sanitized[key] = sanitizeObject(value);
      } else {
        sanitized[key] = value;
      }
    }
    return sanitized;
  };

  const {
    productInformation = {},
    problemDescription = {},
    requestor = {},
    expenses = {},
  } = {
    productInformation: sanitizeObject(formData.productInformation || {}),
    problemDescription: sanitizeObject(formData.problemDescription || {}),
    requestor: sanitizeObject(formData.requestor || {}),
    expenses: sanitizeObject(formData.expenses || {}),
  };

  const currencyIsoCode = expenses.accountRates?.currency || "";
  const rawCaseRefs = problemDescription.caseReferenceNumber || [];
  const caseReferenceNumber = Array.isArray(rawCaseRefs)
    ? rawCaseRefs.map((ref) => (typeof ref === "string" ? ref : ref.caseReference || ref.id))
    : rawCaseRefs
      ? [rawCaseRefs]
      : [];

  const mtpCaseReferences =
    problemDescription.mtpCaseReferences || requestor.mtpCaseReferences || [];

  const [primaryServiceBulletin, otherServiceBulletins] = splitServiceBulletins(
    problemDescription.serviceBulletin
  );

  const hasExpiredWarranty = productInformation.hasExpiredWarranty || false;

  const requestBody = {
    atlasCaseNumber: problemDescription.atlasCaseNumber || "",
    businessArea: productInformation.businessArea || "",
    caseReferenceNumber,
    contactDetails: requestor.contactInfo || "",
    contactEmail: extractEmail(requestor.contactInfo),
    contactName: requestor.contact || "",
    currencyIsoCode,
    dateDelivered: problemDescription.dateDelivered || "",
    dateReceived: hasExpiredWarranty
      ? productInformation.dateReceived || ""
      : problemDescription.dateReceived || "",
    dateRepaired: problemDescription.dateRepaired || "",
    description: problemDescription.failureDescription || "",
    distributionPartnerDetails: [requestor.distributionPartner, requestor.distributionPartnerInfo]
      .filter(Boolean)
      .join("\n"),
    distributionPartnerID: requestor.distributionPartnerAccountId || "",
    failure: problemDescription.failure || "",
    failureCategory: problemDescription.requestReason || "",
    isNewDefectiveServicePart: productInformation.isNewDefectiveServicePart || false,
    isFieldServiceForDiscretionaryReimbursement: expenses.isFieldServiceJob === "yes",
    labor: mapLaborArray(expenses.laborTable, expenses.accountRates),
    mtpCaseReferences,
    otherCosts: mapOtherCosts(expenses.chargesTable, currencyIsoCode),
    otherServiceBulletins: problemDescription.otherServiceBulletins || "",
    partNumber: productInformation.partNumber || "",
    partnerCRMCase: requestor.partnerReferenceNumber || "",
    partnerReferenceNumber: requestor.partnerReferenceNumber || "",
    planType: productInformation.planType || "",
    serviceBulletinExternalId: primaryServiceBulletin || "",
    otherServiceBulletinIds: otherServiceBulletins || [],
    policyType: productInformation.policyType || "",
    policyNumber: productInformation.policyNumber || "",
    previousAtlasNumber: problemDescription.previousAtlasNumber || "",
    datePreviousRepair: problemDescription.datePreviousRepair || "",
    approvalExceptionReason:
      problemDescription.reasonForApprovalRequest ||
      problemDescription.approvalExceptionReason ||
      "",

    approverName: problemDescription.approverName || "",
    applicableFailureCategories: problemDescription.requestReasonItems || "",
    productName: productInformation.productName || "",
    productDescription: productInformation.productDescription || "",
    registrationStatus: productInformation.registrationStatus || "",
    repairDescription: problemDescription.repairDescription || "",
    repairedProductDescription: problemDescription.repairedProductDescription || "",
    associatedPartNumber: problemDescription.repairedProductPartNumber || "",
    salesOrderNumber: productInformation.salesOrderNumber || "",
    serialNumber: productInformation.serialNumber || "",
    serialNumberForAssociatedPart: problemDescription.serialNumberForAssociatedPart || "",
    serialNumberStatus: productInformation.serialNumberStatus || "",
    serviceParts: mapServiceParts(expenses.accountRates, expenses.partsTable, currencyIsoCode),
    stepsTakenToVerifyFailure: problemDescription.stepsTakenToVerifyFailure || "",
    subject: problemDescription.subject || "",
    symptom: problemDescription.symptom || "",
    technicalAnalysis: problemDescription.technicalAnalysis || "",
    technicianEmail: requestor.technicianEmail || "",
    technicianName: requestor.technicianName || "",
    typeOfContract: productInformation.contractType || "",
    warrantyException: productInformation.warrantyException || "",
  };

  return removeEmptyValues(requestBody);
};

/**
 * Maps API draft response back to formData format (for loading drafts)
 * @param {Object} draftData - Draft data from API (flat structure)
 * @returns {Object} FormData structure
 */
export const mapDraftResponseToFormData = (draftData, attachments) => {
  if (!draftData) {
    return {
      productInformation: {},
      problemDescription: {},
      requestor: {},
      expenses: {},
    };
  }

  const serviceParts = draftData.serviceParts || [];
  const labor = Array.isArray(draftData.labor) ? draftData.labor[0] : draftData.labor || {};
  const otherCosts = draftData.otherCosts || [];

  const hasExpiredWarranty = draftData.hasExpiredWarranty || false;

  return {
    productInformation: {
      serialNumber: draftData.serialNumber || "",
      partNumber: draftData.partNumber || "",
      salesOrderNumber: draftData.salesOrderNumber || "",
      isNewDefectiveServicePart: draftData.isNewDefectiveServicePart || false,
      ...(hasExpiredWarranty && {
        hasExpiredWarranty: true,
        dateReceived: draftData.dateReceived || "",
      }),
    },

    problemDescription: {
      subject: draftData.subject || "",
      failureDescription: draftData.description || "",
      dateReceived: hasExpiredWarranty ? "" : draftData.dateReceived || "",
      dateRepaired: draftData.dateRepaired || "",
      dateDelivered: draftData.dateDelivered || "",
      requestReason: draftData.failureCategory || draftData.requestReason || "",
      repairedProductDescription: draftData.repairedProductDescription || "",
      repairedProductPartNumber: draftData.associatedPartNumber || "",
      serialNumberForAssociatedPart: draftData.serialNumberForAssociatedPart || "",
      repairDescription: draftData.repairDescription || "",
      symptom: draftData.symptom || "",
      failure: draftData.failure || "",
      atlasCaseNumber: draftData.atlasCaseNumber || "",
      previousAtlasNumber: draftData.previousAtlasNumber || "",
      datePreviousRepair: draftData.datePreviousRepair || "",
      mtpCaseReferences: draftData.mtpCaseReferences || [],
      serviceBulletinExternalId: draftData.serviceBulletinExternalId || "",
      otherServiceBulletins: draftData.otherServiceBulletins || "",
      technicalAnalysis: draftData.technicalAnalysis || "",
      stepsTakenToVerifyFailure: draftData.stepsTakenToVerifyFailure || "",
      bulletinIds:
        combineServiceBulletins(
          draftData.serviceBulletinExternalId,
          draftData.otherServiceBulletinIds || []
        ) || [],
      reasonForApprovalRequest:
        draftData.approvalExceptionReason || draftData.reasonForApprovalRequest || "",
      approverName: draftData.approverName || "",
      attachments: (attachments || [])
        .filter((attachment) => attachment.meta?.section === "problemDescription")
        .map((attachment) => ({
          attachmentId: attachment.attachmentId || "",
          fileName: attachment.fileName || "",
          contentType: attachment.contentType || "",
          syncStatus: attachment.syncStatus || "",
          syncError: attachment.syncError || null,
          meta: attachment.meta || {},
        })),
      caseReferenceNumber: Array.isArray(draftData.caseReferenceNumber)
        ? draftData.caseReferenceNumber
        : draftData.caseReferenceNumber
          ? [draftData.caseReferenceNumber]
          : [],
    },

    requestor: {
      technicianEmail: draftData.technicianEmail || "",
      technicianName: draftData.technicianName || "",
      contact: draftData.contactName || "",
      contactInfo: draftData.contactDetails || "",
      distributionPartner:
        draftData.distributionPartnerName ||
        (draftData.distributionPartnerDetails
          ? draftData.distributionPartnerDetails.split("\n")[0].trim()
          : ""),
      distributionPartnerAccountId: draftData.distributionPartnerID || "",
      distributionPartnerInfo: draftData.distributionPartnerDetails
        ? draftData.distributionPartnerDetails.split("\n").slice(1).join("\n").trim()
        : "",
      partnerReferenceNumber: draftData.partnerReferenceNumber || "",
    },

    expenses: {
      partsTable: serviceParts.map((part) => ({
        id: part.externalId || part.partNumber,
        partNumber: part.partNumber || "",
        partDescription: part.partDescription || "",
        quantity: part.quantity || 0,
        unitPrice: part.price || 0,
        requestedTotalAmount: part.reqAmt || 0,
        totalPartCost: part.totalPartCost || 0,
        partReturn: toReturnPartLabel(part.returnPart),
        partType: part.partType || "",
        partLabourHours: part.partLabourHours || 0,
      })),

      laborTable: labor
        ? [
            {
              id: "labor1",
              requestedLabourHours: labor.requestedHours?.toString() || "",
              actualLabourHours: labor.requestedHours?.toFixed(2) || 0,
              labourChargePerHour: labor.rate || 0,
              adjustedAmount: labor.totalLaborCost || 0,
              adjustedHours: labor.requestedHours?.toFixed(2) || 0,
            },
          ]
        : [],

      chargesTable: otherCosts.map((cost, index) => ({
        id:
          cost.externalId ||
          `charge-${cost.costCategoryType || "other"}-${cost.amount || 0}-${index}`,
        expenseType: cost.costCategoryType || "",
        price: cost.amountPerUnit?.toString() || "0",
        quantity: cost.unitUsage || 1,
        uom: cost.uOM || "",
        total: cost.amount || 0,
      })),

      accountRates: {
        labourRate: labor?.rate || 0,
        currency: labor?.currencyIsoCode || draftData.currencyIsoCode || "",
        fieldServiceLabourRate: labor?.fieldServiceRate || labor?.rate || 0,
      },

      isFieldServiceJob: draftData.isFieldServiceForDiscretionaryReimbursement ? "yes" : "no",

      attachments: (attachments || [])
        .filter((attachment) => {
          const section = attachment.meta?.section || "";
          return section.toLowerCase().startsWith("expense");
        })
        .map((attachment) => ({
          attachmentId: attachment.attachmentId,
          fileName: attachment.fileName,
          contentType: attachment.contentType,
          syncStatus: attachment.syncStatus,
          syncError: attachment.syncError,
          meta: attachment.meta,
        })),
    },
  };
};

export default {
  mapFormDataToDraftRequest,
  mapDraftResponseToFormData,
};
