/**
 * Case Data Mapper
 *
 * Maps the case API response structure to the form data format used in the UI
 */

import { convertDateFormat } from "../../utils/DateUtils/dateUtils";
import { toReturnPartLabel } from "./draftDataMapper";

/**
 * Calculate total parts cost from service parts including reimbursement
 * @param {Array} serviceParts - Service parts array
 * @returns {number} Total parts cost with reimbursement
 */
const calculateTotalParts = (serviceParts = []) => {
  const totalParts = serviceParts.reduce((total, part) => {
    const unitPrice = parseFloat(part.price) || 0;
    const quantity = parseFloat(part.quantity) || 0;
    return total + unitPrice * quantity;
  }, 0);

  const reimbursementPercent = getAdditionalReimbursementPercentage(serviceParts);
  const reimbursementAmount = (totalParts * reimbursementPercent) / 100;

  return totalParts + reimbursementAmount;
};

/**
 * Calculate total labor cost from labor array
 * @param {Array} laborArray - Labor array
 * @returns {number} Total labor cost
 */
const calculateTotalLabor = (laborArray = []) => {
  if (!Array.isArray(laborArray)) {
    const labor = laborArray || {};
    return parseFloat(labor.totalLaborCost) || 0;
  }
  return laborArray.reduce((total, labor) => {
    return total + (parseFloat(labor.totalLaborCost) || 0);
  }, 0);
};

/**
 * Calculate total other costs
 * @param {Array} otherCosts - Other costs array
 * @returns {number} Total other costs
 */
const calculateTotalOtherCosts = (otherCosts = []) => {
  return otherCosts.reduce((total, cost) => {
    return total + (parseFloat(cost.amount) || 0);
  }, 0);
};

/**
 * Get additional reimbursement percentage from service parts
 * Uses the first non-zero reimbursement percentage found
 * @param {Array} serviceParts - Service parts array
 * @returns {number} Additional reimbursement percentage
 */
const getAdditionalReimbursementPercentage = (serviceParts = []) => {
  if (serviceParts.length === 0) return 0;

  const partWithReimbursement = serviceParts.find(
    (part) => parseFloat(part.additionalReimbursement) > 0
  );

  return parseFloat(partWithReimbursement?.additionalReimbursement) || 0;
};

/**
 * Calculate total amount by summing all cost components
 * @param {number} totalParts - Total parts cost (already includes reimbursement)
 * @param {number} totalLabor - Total labor cost
 * @param {number} totalOtherCosts - Total other costs
 * @returns {number} Total amount
 */
const calculateTotalAmount = (totalParts, totalLabor, totalOtherCosts) => {
  return totalParts + totalLabor + totalOtherCosts;
};

/**
 * Format currency value
 * @param {number} amount - Amount to format
 * @param {string} currency - Currency code
 * @returns {string} Formatted currency string
 */
const formatCurrency = (amount, currency) => {
  if (!currency) {
    return new Intl.NumberFormat("en-US", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(amount);
  }
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
};

/**
 * Map service bulletin table data
 * @param {string} serviceBulletinExternalId - Service bulletin external ID
 * @param {string} serviceBulletinOverview - Service bulletin overview
 * @param {Array} otherServiceBulletinDetails - Other service bulletin details
 * @returns {Array} Service bulletin table data
 */
const mapServiceBulletinTable = (
  serviceBulletinExternalId,
  serviceBulletinOverview,
  otherServiceBulletinDetails
) => {
  const otherBulletinRows = (
    Array.isArray(otherServiceBulletinDetails) ? otherServiceBulletinDetails : []
  )
    .filter((detail) => detail?.externalId)
    .map((detail) => ({
      id: detail.externalId,
      serviceBulletinNumber: detail.externalId,
      bulletinOverview: detail.overview || "",
    }));

  if (!serviceBulletinExternalId && otherBulletinRows.length === 0) {
    return [];
  }

  const primaryBulletinRows = serviceBulletinExternalId
    ? [
        {
          id: serviceBulletinExternalId,
          serviceBulletinNumber: serviceBulletinExternalId,
          bulletinOverview: serviceBulletinOverview || "",
        },
      ]
    : [];

  return [...primaryBulletinRows, ...otherBulletinRows];
};

/**
 * Maps API case response to formData format
 * @param {Object} caseData - Case data from API
 * @returns {Object} FormData structure with sections
 */
export const mapCaseResponseToFormData = (caseData) => {
  if (!caseData) {
    return {
      productInformation: {},
      problemDescription: {},
      requestor: {},
      expenses: {},
    };
  }

  const data = caseData.data || {};
  const serviceParts = data.serviceParts || [];
  const laborData = data.labor;
  const labor = Array.isArray(data.labor) ? data.labor[0] : data.labor || {};
  const otherCosts = data.otherCosts || [];
  const currencyCode = caseData.currencyIsoCode || "";
  const totalPartsAmount = calculateTotalParts(serviceParts);
  const totalLaborAmount = calculateTotalLabor(laborData);
  const totalOtherCostsAmount = calculateTotalOtherCosts(otherCosts);
  const reimbursementPercent = getAdditionalReimbursementPercentage(serviceParts);
  const totalAmount = calculateTotalAmount(
    totalPartsAmount,
    totalLaborAmount,
    totalOtherCostsAmount
  );
  return {
    caseNumber: caseData.caseNumber || "",
    caseType: caseData.caseType || "",
    status: caseData.status || data.status || "",
    origin: data.origin || "",
    mtpCaseNumber: data.mtpCaseNumber || "",
    externalCaseStatus: caseData.externalCaseStatus || data.externalCaseStatus || "",
    submittedAt: caseData.submittedAt || "",
    isCaseData: true,

    productInformation: {
      serialNumber: typeof caseData.serialNumber === "string" ? caseData.serialNumber.trim() : "",
      serialized:
        typeof caseData.serialNumber === "string" ? caseData.serialNumber.trim().length > 0 : false,
      partNumber: caseData.partNumber || "",
      productDescription: caseData.productDescription || "--",
      productName: data.productName || "--",
      serialNumberStatus: data.serialNumberStatus || "",
      salesOrderNumber: data.salesOrderNumber || "",
      salesOrder: data.salesOrderNumber || "--",
      planType: data.planType || "--",
      policyType: data.policyType || "--",
      policyNumber: data.policyNumber || "--",
      contractType: data.typeOfContract || "--",
      businessArea: data.businessArea || "--",
      registrationStatus: data.registrationStatus || "",
      repairedProductPartNumber: data.repairedProductPartNumber || "",
      customProductInformationTitle: "Product and Warranty Details",
      warrantyEndDate: data.warrantyEndDate || "--",
    },

    problemDescription: {
      subject: caseData.subject || "",
      failureDescription: caseData.description || "",
      dateReceived: convertDateFormat(data.dateReceived) || "",
      dateRepaired: convertDateFormat(data.dateRepaired) || "",
      dateDelivered: convertDateFormat(data.dateReturnedShipped) || "",
      requestReason: data.failureCategory || "",
      serialNumberForAssociatedPart: data.serialNumberForAssociatedPart || "",
      failureCategory: data.failureCategory || "",
      repairDescription: data.repairDescription || "",
      repairedProductDescription: "Product Description: " + (data.associatedPartDetails || "-"),
      repairedProductPartNumber: data.associatedPartNumber || "",
      symptom: data.symptom || "",
      failure: data.failure || "",
      atlasCaseNumber: data.atlasCaseNumber || "",
      previousAtlasNumber: data.previousAtlasNumber || "",
      datePreviousRepair: convertDateFormat(data.datePreviousRepair) || "",
      approverName: data.approverName || "",
      mtpCaseReferences: data.mtpCaseReferences || [],
      warrantyException: data.warrantyException || "--",
      serviceBulletinExternalId: data.serviceBulletinExternalId || "",
      otherServiceBulletins: data.otherServiceBulletins || "",
      technicalAnalysis: data.technicalAnalysis || "",
      stepsTakenToVerifyFailure: data.stepsTakenToVerifyFailure || "",
      failureVerified: data.failureVerified || false,
      pendingDevelopment: data.pendingDevelopment || false,
      priority: caseData.priority || "",
      returnToLocationText: data.returnToLocationText || "",
      dateReturnedShipped: convertDateFormat(data.dateReturnedShipped) || "",
      partAssistance: data.partAssistance || "",
      applicableFailureCategories: data.applicableFailureCategories || "",
      reasonForApprovalRequest: data.reasonForApprovalRequest || data.approvalExceptionReason || "",
      hideAttachmentSection: true,
      customProblemDescriptionTitle: "Problem Details",
      caseReferenceNumber: Array.isArray(data.mtpCaseReferences)
        ? data.mtpCaseReferences
        : data.caseReferenceNumber
          ? [data.caseReferenceNumber]
          : [],

      serviceBulletinTable: mapServiceBulletinTable(
        data.serviceBulletinExternalId || "",
        data.serviceBulletinOverview || "",
        data.otherServiceBulletinDetails || []
      ),
    },

    requestor: {
      technicianEmail: data.technicianEmail || "",
      technicianName: data.technicianName || "",
      contact: data.contactName || "",
      contactEmail: caseData.contactEmail || "",
      contactInfo: caseData.contactEmail || "",
      contactExternalId: data.contactExternalId || "",
      distributionPartner: data.distributionPartnerName || "",
      distributionPartnerAccountId: data.distributionPartnerID || data.distributionPartnerId || "",
      distributionPartnerInfo: data.distributionPartnerAddress || "",
      partnerReferenceNumber: data.partnerCRMCase || data.partnerCRMCaseReference || "",
      customRequestorTitle: "Requestor Details",
    },

    expenses: {
      partsTable: serviceParts.map((part, index) => ({
        id: part.externalId || part.partNumber || `part-${index}`,
        partNumber: part.partNumber || "",
        partDescription: part.partDescription || "",
        quantity: part.quantity || 0,
        unitPrice: part.price || 0,
        totalPartCost: part.totalPartCost || 0,
        partReturn: toReturnPartLabel(part.returnPart),
        partType: part.partType || "",
        warranty: part.warranty || false,
        partLabourHours: part.partLaborHour || 0,
        additionalReimbursement: part.additionalReimbursement || 0,
        additionalReimbursementAmount: part.additionalReimbursementAmount || 0,
        missingPrice: part.missingPrice || false,
        isPartRecentlyPurchased: part.isPartRecentlyPurchased || false,
        isPartPickedFromBom: part.isPartPickedFromBOM || false,
        apiPrice: part.apiPrice || null,
        apiMsg: part.apiMsg || null,
        isWarrantable: part.isWarrantable,
        customExpensesTitle: "Expense Details",
      })),

      laborTable: labor
        ? [
            {
              id: "labor1",
              requestedLabourHours: labor.requestedHours?.toString() || "",
              actualLabourHours: labor.requestedHours?.toFixed(2) || 0,
              adjustedHours: labor.hours?.toFixed(2) || 0,
              labourChargePerHour: labor.rate || 0,
              adjustedAmount: labor.totalLaborCost?.toString() || 0,
              warranty: labor.warranty,
              isWarrantable: labor.isWarrantable,
            },
          ]
        : [],

      chargesTable: otherCosts.map((cost, index) => ({
        id:
          cost.externalId ||
          `charge-${cost.costCategoryType || "other"}-${cost.amount || 0}-${index}`,
        expenseType: cost.costCategoryType || "",
        price: cost.amountPerUnit?.toString() || "0",
        quantity: cost.unitUsage || cost.unitsUsage || 1,
        uom: cost.uOM || "",
        total: cost.amount || 0,
        warranty: cost.warranty || false,
        isWarrantable: cost.isWarrantable,
      })),

      customExpensesTitle: "Expense Details",
      isFieldServiceJob: data.isFieldServiceForDiscretionaryReimbursement ? "yes" : "no",

      accountRates: {
        labourRate: labor?.rate || 0,
        currency: caseData.currencyIsoCode || "",
        reimbursementRate: reimbursementPercent || 0,
      },
    },

    attachments: (caseData.attachments || []).map((attachment) => ({
      attachmentId: attachment.attachmentId || "",
      fileName: attachment.fileName || "",
      contentType: attachment.contentType || "",
      syncStatus: attachment.syncStatus || "",
      syncError: attachment.syncError || null,
      meta: attachment.meta || {},
    })),
    totalAttachments: caseData.totalAttachments || 0,
    meta: caseData.meta || {},

    resolution: {
      dateApprovedAndClosed:
        (convertDateFormat(data.pendingPaymentDate || data.approvedDate, "dd month yyyy") ||
          "N/A") +
        " - " +
        (convertDateFormat(data.closedDate, "dd month yyyy") || "N/A"),
      additionalComments:
        caseData.status === "Rejected"
          ? data.rejectedReason
          : data.oracleReferenceNumber
            ? data.oracleReferenceNumber + " " + convertDateFormat(data.transactionDate)
            : "-",

      totalParts: formatCurrency(totalPartsAmount, currencyCode),
      totalLabor: formatCurrency(totalLaborAmount, currencyCode),
      totalOtherCosts: formatCurrency(totalOtherCostsAmount, currencyCode),
      totalAmount: formatCurrency(totalAmount, currencyCode),
    },
  };
};

/**
 * Maps a single case from the cases list response
 * @param {Object} caseItem - Case item from cases list
 * @returns {Object} Simplified case object
 */
export const mapCaseListItem = (caseItem) => {
  if (!caseItem) return {};

  return {
    caseNumber: caseItem.caseNumber || "",
    caseType: caseItem.caseType || "",
    status: caseItem.status || "",
    externalCaseStatus: caseItem.externalCaseStatus || "",
    productDescription: caseItem.productDescription || "",
    submittedAt: caseItem.submittedAt || "",
    serialNumber: caseItem.data?.serialNumber || "",
    partNumber: caseItem.data?.partNumber || "",
    subject: caseItem.data?.subject || "",
  };
};

export default {
  mapCaseResponseToFormData,
  mapCaseListItem,
};
