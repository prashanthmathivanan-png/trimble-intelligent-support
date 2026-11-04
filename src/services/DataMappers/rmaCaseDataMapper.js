/**
 * RMA Case Data Mapper
 *
 * Maps a submitted RMA case API response (Repair or Replacement) into the
 * UI-shaped `formData` consumed by the RMA view-case screens: the four
 * shared create-flow sections (`rmaProductInformation`, `rmaCaseType`,
 * `rmaProblem`, `rmaRequestor`) plus a `resolution` block that feeds the
 * config-driven `TicketHeader`. Money fields default to a formatted `0.00`
 * instead of being omitted, since the header always renders an amount.
 */

import { convertDateFormat } from "../../utils/DateUtils/dateUtils";
import { mapRmaExpensesSection } from "./RmaMappers/rmaExpensesMapper";
import {
  buildReturnAddressResponseState,
  mapSingleServiceBulletin,
} from "./RmaMappers/rmaDraftMapperShared";
import { calculateRmaExpensesSummary } from "../../components/rmasegments/RmaExpenses/utils/rmaExpensesUtils";
import { CASE_TYPES } from "../../enums/caseTypes";

/**
 * Format the fulfillment center name and address into a single string.
 * @param {Object} fulfillmentCenter - Fulfillment center object
 * @returns {string} Formatted fulfillment center string
 */
const formatFulfillmentCenter = (fulfillmentCenter) => {
  if (!fulfillmentCenter || typeof fulfillmentCenter !== "object") return "-";

  const { name, address } = fulfillmentCenter;
  if (!name && !address) return "-";

  const lines = [name, address?.replace(/<br\s*\/?>/gi, "\n").replace(/<[^>]*>/g, "")].filter(
    Boolean
  );

  return lines.join("\n") || "-";
};

/**
 * Format an amount as a currency string, using the currency symbol from the
 * case data or the default currency symbol if not provided.
 * @param {number|string} amount - Amount to format
 * @param {string} currency - Currency symbol
 * @returns {string} Formatted currency string
 */
const formatCurrency = (amount, currency = "") => {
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

const readOutOfBoxFailure = (data = {}) => {
  if (typeof data.isOutOfBoxFailure === "boolean") return data.isOutOfBoxFailure;
  if (typeof data.outOfBoxFailure === "boolean") return data.outOfBoxFailure;
  return null;
};

/**
 * Normalize case reference numbers to an array regardless of API shape.
 * @param {Array|string} caseReferenceNumbers - Case reference number(s)
 * @returns {Array} Normalized case reference numbers
 */
const normalizeMtpCaseReferences = (caseReferenceNumbers) => {
  const raw = caseReferenceNumbers || [];
  return Array.isArray(raw) ? raw : [raw];
};

/**
 * Map an attachment record to the shape shared by the header dropzone and
 * the RMA problem-description file list.
 * @param {Object} attachment - Raw attachment record
 * @returns {Object} Mapped attachment
 */
const mapAttachment = (attachment) => ({
  attachmentId: attachment.attachmentId || "",
  fileName: attachment.fileName || "",
  contentType: attachment.contentType || "",
  syncStatus: attachment.syncStatus || "",
  syncError: attachment.syncError || null,
  meta: attachment.meta || {},
});

/**
 * Filter the case's attachments down to the ones attached to the problem
 * section, mirroring the draft mapper's `rmaProblem` file filtering.
 * @param {Array} attachments - Full case attachment list
 * @returns {Array} Attachments scoped to `rmaProblem`
 */
const filterProblemAttachments = (attachments = []) =>
  (attachments || [])
    .filter((attachment) => attachment.meta?.section === "rmaProblem")
    .map(mapAttachment);

/**
 * Normalize service center from API wire format (string or address object)
 * into the display string expected by the resolution header.
 * @param {string|Object} serviceCenter - Service center from API
 * @returns {string} Display string for the ticket header
 */
const resolveServiceCenter = (serviceCenter) => {
  if (!serviceCenter) return "";
  if (typeof serviceCenter === "string") return serviceCenter;
  if (typeof serviceCenter !== "object") return "";

  const {
    name,
    serviceCenterId,
    addressLine1,
    addressLine2,
    city,
    state,
    postalCode,
    countryName,
  } = serviceCenter;

  const lines = [
    name || serviceCenterId,
    addressLine1,
    addressLine2,
    [city, state].filter(Boolean).join(", "),
    [countryName, postalCode].filter(Boolean).join(", "),
  ].filter(Boolean);

  return lines.join("\n");
};

/**
 * Maps an RMA (Repair/Replacement) case API response to the view-case
 * formData shape. Never called for a live draft/create flow, so no
 * eligibility re-resolution or refetch is triggered downstream.
 * @param {Object} caseData - Case data from API
 * @returns {Object} FormData structure with RMA sections + resolution block
 */
export const mapRmaCaseResponseToFormData = (caseData) => {
  if (!caseData) {
    return {
      isCaseData: true,
      rmaProductInformation: {},
      rmaCaseType: {},
      rmaProblem: {},
      rmaRequestor: {},
      problemDescription: {},
      rmaExpenses: {},
      resolution: {},
    };
  }

  const data = caseData.data || {};
  const attachments = caseData.attachments || [];
  const hasSerialNumber =
    typeof caseData.serialNumber === "string" && caseData.serialNumber.trim().length > 0;
  const isSerialized = typeof data.isSerialized === "boolean" ? data.isSerialized : hasSerialNumber;

  const summaryTableExpenses = calculateRmaExpensesSummary(data);

  return {
    caseNumber: caseData.caseNumber || "",
    caseType: caseData.caseType || "",
    status: caseData.status || data.status || "",
    origin: data.origin || "",
    mtpCaseNumber: data.mtpCaseNumber || "",
    externalCaseStatus: caseData.externalCaseStatus || data.externalCaseStatus || "",
    submittedAt: caseData.submittedAt || "",
    isCaseData: true,

    rmaProductInformation: {
      serialNumber: hasSerialNumber ? caseData.serialNumber.trim() : "",
      serialized: isSerialized,
      isSerialized,
      partNumber: caseData.partNumber || data.partNumber || "",
      productDescription: data.productDescription || caseData.productDescription || "--",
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
      warrantyEndDate: data.warrantyEndDate || "--",
      quantity: data.quantity ?? "",
      customProductInformationTitle: "Product and Warranty Details",
      resolvedCaseType: caseData.recordType || caseData.caseType || "",
      doaReconciled: true,
    },

    rmaCaseType: {
      selectedCaseType: caseData.recordType || caseData.caseType || "",
      outOfBoxFailure: readOutOfBoxFailure(data),
      resolvedCaseType: caseData.recordType || caseData.caseType || "",
      baseCaseType: caseData.recordType || caseData.caseType || "",
      doaFlipped: Boolean(data.doaFlipped),
    },

    rmaProblem: {
      requestReason: data.failureCategory || data.requestReason || "",
      problemType: data.problemType || data.problemTypeCode || "",
      serialNumberForAssociatedPart: data.serialNumberForAssociatedPart || "",
      subject: caseData.subject || data.subject || "",
      description: caseData.description || data.description || "",
      deliveryShipNumber: data.deliveryShipNumber || "",
      failureDescription: caseData.description || data.description || "",
      symptom: data.symptom || "",
      failure: data.failure || "",
      stepsTakenToVerifyFailure: data.stepsTakenToVerifyFailure || "",
      reasonForApprovalRequest: data.approvalExceptionReason || data.reasonForApprovalRequest || "",
      approverName: data.approverName || "",
      bulletinDescription: data.otherServiceBulletins || data.bulletinDescription || "",
      serviceBulletins: mapSingleServiceBulletin(data),
      caseReferenceNumber: normalizeMtpCaseReferences(data.mtpCaseReferences),
      files: filterProblemAttachments(attachments),
      quantity: data.quantity ?? "",
      hideAttachmentSection: true,
    },

    rmaRequestor: {
      contact: data.contactName || data.contactExternalId || "",
      contactInfo: data.contactEmail || caseData.contactEmail || "",
      distributionPartner: data.distributionPartnerName || "",
      distributionPartnerAccountId: data.distributionPartnerID || data.distributionPartnerId || "",
      distributionPartnerInfo: data.distributionPartnerAddress || "",
      partnerReferenceNumber: data.partnerReferenceNumber || data.partnerCRMCase || "",
      ...buildReturnAddressResponseState(data),
    },

    problemDescription: {
      requestReason: data.failureCategory || data.requestReason || "",
    },

    rmaExpenses: mapRmaExpensesSection(data, caseData),

    attachments: attachments.map(mapAttachment),
    totalAttachments: caseData.totalAttachments || attachments.length || 0,
    meta: caseData.meta || {},

    resolution: {
      // Repair
      dateApprovedAndClosed:
        (convertDateFormat(data.approvedDate, "dd month yyyy") || "N/A") +
        " - " +
        (convertDateFormat(data.closedDate, "dd month yyyy") || "N/A"),
      poNumber: data.poNumber || "-",
      serviceCenter: resolveServiceCenter(data.serviceCenter) || "-",
      formOfPayment: data.formOfPayment || "-",
      totalParts: formatCurrency(summaryTableExpenses.totalParts, caseData.currencyIsoCode),
      totalOtherCosts: formatCurrency(
        summaryTableExpenses.totalOtherCosts,
        caseData.currencyIsoCode
      ),
      totalLabor: formatCurrency(summaryTableExpenses.totalLabor, caseData.currencyIsoCode),
      totalAmount: formatCurrency(summaryTableExpenses.grandTotal, caseData.currencyIsoCode),

      // Replace
      orderBookedAndClosed:
        (convertDateFormat(data.orderBookedDate, "dd month yyyy") || "N/A") +
        " - " +
        (convertDateFormat(data.closedDate, "dd month yyyy") || "N/A"),
      replacementSalesOrder: data.replacementSalesOrderNumber || "-",
      replacementPartNumber: data.replacementPartNumber || "-",
      billingSalesOrder: data.billingSalesOrderNumber || "-",
      fulfilmentCenter: formatFulfillmentCenter(data.fulfillmentCenter),
      returnSalesOrder: data.returnSalesOrderNumber || "-",
      instructionDetails: data.returnToLocationText || "-",
      replacementOrderShippedDate: data.replacementOrderShippedDate || "-",

      // Misshipment
      resolutionDate:
        convertDateFormat(data.resolutionDate || data.closedDate, "dd month yyyy") || "-",
      resolution: data.resolution || data.additionalComments || "-",
    },
  };
};

/**
 * Maps an RMA Upgrade case response to the upgrade-specific view shape.
 * Reuses the existing RMA mapper for normalization, then remaps the problem section.
 * @param {Object} caseData - Case data from API
 * @returns {Object} FormData structure for RMA Upgrade view
 */
export const mapRmaUpgradeCaseResponseToFormData = (caseData) => {
  const mapped = mapRmaCaseResponseToFormData(caseData);
  const outOfBoxFailure =
    typeof mapped.rmaCaseType?.outOfBoxFailure === "boolean"
      ? mapped.rmaCaseType.outOfBoxFailure
      : null;

  return {
    ...mapped,
    caseType: CASE_TYPES.RMA_UPGRADE,
    rmaProductInformation: {
      ...mapped.rmaProductInformation,
      resolvedCaseType: CASE_TYPES.RMA_UPGRADE,
      resolvedRequestReasons: [],
    },
    rmaCaseType: {
      selectedCaseType: CASE_TYPES.RMA_UPGRADE,
      resolvedCaseType: CASE_TYPES.RMA_UPGRADE,
      outOfBoxFailure,
      baseCaseType: CASE_TYPES.RMA_UPGRADE,
      doaFlipped: false,
    },
    rmaProblem: {
      subject: mapped.rmaProblem?.subject || "",
      failureDescription: mapped.rmaProblem?.failureDescription || "",
      description: mapped.rmaProblem?.description || mapped.rmaProblem?.failureDescription || "",
      symptom: mapped.rmaProblem?.symptom || "",
      failure: mapped.rmaProblem?.failure || "",
      caseReferenceNumber: mapped.rmaProblem?.caseReferenceNumber || [],
      files: mapped.rmaProblem?.files || [],
      hideAttachmentSection: true,
    },
    rmaExpenses: {},
  };
};

export default {
  mapRmaCaseResponseToFormData,
  mapRmaUpgradeCaseResponseToFormData,
};
