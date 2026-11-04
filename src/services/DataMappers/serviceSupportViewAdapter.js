import { CASE_TYPES } from "../../enums/caseTypes";
import { convertDateFormat } from "../../utils/DateUtils/dateUtils";

const parseCaseDataPayload = (rawData) => {
  if (!rawData) return {};
  if (typeof rawData === "object") return rawData;
  if (typeof rawData !== "string") return {};

  try {
    return JSON.parse(rawData);
  } catch {
    return {};
  }
};

const mapAttachments = (attachments = []) =>
  attachments.map((attachment) => ({
    attachmentId: attachment.attachmentId || "",
    fileName: attachment.fileName || "",
    contentType: attachment.contentType || "",
    syncStatus: attachment.syncStatus || "",
    syncError: attachment.syncError || null,
    meta: attachment.meta || {},
  }));

const toCaseReferenceArray = (raw) => {
  if (Array.isArray(raw)) {
    return raw
      .map((item) => (typeof item === "string" ? item : item?.caseReference || item?.id || ""))
      .filter(Boolean);
  }
  if (!raw) return [];
  return [String(raw)];
};

const splitPartnerDetails = (rawDetails) => {
  const details = String(rawDetails || "").trim();
  if (!details) {
    return { distributionPartner: "", distributionPartnerInfo: "" };
  }

  const lines = details
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);

  return {
    distributionPartner: lines[0] || "",
    distributionPartnerInfo: lines.slice(1).join("\n"),
  };
};

const parseContactDetails = (rawDetails, fallbackEmail = "") => {
  const details = String(rawDetails || "").trim();
  if (!details) {
    return {
      contact: fallbackEmail || "",
      contactInfo: fallbackEmail || "",
    };
  }

  const lines = details
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);

  if (lines.length === 0) {
    return {
      contact: fallbackEmail || "",
      contactInfo: fallbackEmail || "",
    };
  }

  const firstLine = lines[0];
  const firstLineHasEmail = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i.test(firstLine);
  if (firstLineHasEmail) {
    return {
      contact: fallbackEmail || firstLine,
      contactInfo: details,
    };
  }

  return {
    contact: firstLine,
    contactInfo: lines.slice(1).join("\n"),
  };
};

const resolveServiceSupportCaseType = (requestedCaseType, responseCaseType, dataPayload) => {
  const normalizedRouteType = String(
    dataPayload?.routeType ||
      dataPayload?.recordType ||
      responseCaseType?.routeType ||
      responseCaseType?.recordType ||
      ""
  )
    .trim()
    .toLowerCase();

  if (normalizedRouteType === CASE_TYPES.REPAIR_ASSISTANCE.toLowerCase()) {
    return CASE_TYPES.REPAIR_ASSISTANCE;
  }

  if (normalizedRouteType === CASE_TYPES.ADMINISTRATIVE_ASSISTANCE.toLowerCase()) {
    return CASE_TYPES.ADMINISTRATIVE_ASSISTANCE;
  }

  if (requestedCaseType === CASE_TYPES.REPAIR_ASSISTANCE) {
    return CASE_TYPES.REPAIR_ASSISTANCE;
  }

  if (requestedCaseType === CASE_TYPES.ADMINISTRATIVE_ASSISTANCE) {
    return CASE_TYPES.ADMINISTRATIVE_ASSISTANCE;
  }

  return CASE_TYPES.ADMINISTRATIVE_ASSISTANCE;
};

const buildServiceContact = (caseData, dataPayload) => {
  const partnerDetails = splitPartnerDetails(dataPayload.distributionPartnerDetails);
  const parsedContact = parseContactDetails(
    dataPayload.contactDetails,
    caseData.contactEmail || ""
  );
  const distributionPartnerAddress = String(dataPayload.distributionPartnerAddress || "").trim();

  return {
    distributionPartner:
      dataPayload.distributionPartnerName || partnerDetails.distributionPartner || "",
    distributionPartnerAccountId:
      dataPayload.distributionPartnerID || dataPayload.distributionPartnerId || "",
    distributionPartnerInfo:
      distributionPartnerAddress || partnerDetails.distributionPartnerInfo || "",
    contact: dataPayload.contactName || parsedContact.contact || caseData.contactEmail || "",
    contactInfo: parsedContact.contactInfo || caseData.contactEmail || "",
  };
};

const buildRepairProductInfo = (caseData, dataPayload) => {
  const firstWarranty = Array.isArray(dataPayload.warranties)
    ? dataPayload.warranties[0] || {}
    : {};
  const serialNumber = String(caseData.serialNumber || dataPayload.serialNumber || "").trim();
  const symptomValues = Array.isArray(dataPayload.symptoms) ? [...dataPayload.symptoms] : [];
  const selectedSymptom = String(dataPayload.symptom || "").trim();
  if (selectedSymptom && !symptomValues.includes(selectedSymptom)) {
    symptomValues.push(selectedSymptom);
  }

  return {
    serialNumber,
    serialized: serialNumber.length > 0,
    partNumber:
      caseData.partNumber || dataPayload.partNumber || dataPayload.partDetails?.partNumber || "",
    productName: dataPayload.partDetails?.partName || dataPayload.productName || "--",
    productDescription:
      caseData.productDescription || dataPayload.partDetails?.partDescription || "--",
    businessArea:
      dataPayload.partDetails?.businessArea ||
      dataPayload.partDetails?.globalBusinessArea ||
      dataPayload.businessArea ||
      "--",
    serialNumberStatus: dataPayload.serialNumberStatus || "",
    salesOrderNumber: dataPayload.salesOrderNumber || "",
    salesOrder: dataPayload.salesOrderNumber || "--",
    planType: firstWarranty.planType || dataPayload.planType || "--",
    policyType: firstWarranty.policyType || dataPayload.policyType || "--",
    contractType: firstWarranty.contractType || dataPayload.typeOfContract || "--",
    warrantyEndDate: firstWarranty.warrantyEndDate || dataPayload.warrantyEndDate || "--",
    symptoms: symptomValues,
  };
};

const buildCommonViewPayload = (caseData, dataPayload) => ({
  caseNumber: caseData.caseNumber || "",
  accountId:
    caseData.accountId ||
    dataPayload.accountId ||
    dataPayload.distributionPartnerID ||
    dataPayload.distributionPartnerId ||
    "",
  status: caseData.status || dataPayload.status || "",
  origin: dataPayload.origin || caseData.origin || "",
  mtpCaseNumber: dataPayload.mtpCaseNumber || "",
  externalCaseStatus: caseData.externalCaseStatus || dataPayload.externalCaseStatus || "",
  submittedAt: caseData.submittedAt || "",
  isCaseData: true,
  attachments: mapAttachments(caseData.attachments || []),
  totalAttachments: caseData.totalAttachments || 0,
  meta: caseData.meta || {},
  resolution: {
    dateApprovedAndClosed: convertDateFormat(dataPayload.closedDate, "dd month yyyy") || "N/A",
    additionalComments: dataPayload.resolution || "-",
  },
});

export const mapServiceSupportCaseToViewData = (caseData, requestedCaseType) => {
  if (!caseData) {
    return {
      caseType: CASE_TYPES.ADMINISTRATIVE_ASSISTANCE,
      serviceProblem: {},
      serviceContact: {},
    };
  }

  const dataPayload = parseCaseDataPayload(caseData.data);
  const resolvedCaseType = resolveServiceSupportCaseType(requestedCaseType, caseData, dataPayload);

  const shared = buildCommonViewPayload(caseData, dataPayload);
  const serviceContact = buildServiceContact(caseData, dataPayload);
  const caseReferenceNumber = toCaseReferenceArray(dataPayload.caseReferenceNumber);

  if (resolvedCaseType === CASE_TYPES.REPAIR_ASSISTANCE) {
    return {
      ...shared,
      caseType: CASE_TYPES.REPAIR_ASSISTANCE,
      repairProductInfo: buildRepairProductInfo(caseData, dataPayload),
      repairProblem: {
        atlasCase: dataPayload.atlasCaseNumber || "",
        subject: caseData.subject || dataPayload.subject || "",
        description: caseData.description || dataPayload.description || "",
        symptom: dataPayload.symptom || "",
        failure: dataPayload.failure || "",
        stepsToVerify: dataPayload.stepsTakenToVerifyFailure || "",
        productDescription: caseData.productDescription || dataPayload.productDescription || "",
        serialNumber: caseData.serialNumber || dataPayload.serialNumber || "",
        partNumber: caseData.partNumber || dataPayload.partNumber || "",
        caseReferenceNumber,
        files: shared.attachments,
      },
      serviceContact,
    };
  }

  return {
    ...shared,
    caseType: CASE_TYPES.ADMINISTRATIVE_ASSISTANCE,
    serviceProblem: {
      subject: caseData.subject || dataPayload.subject || "",
      description: caseData.description || dataPayload.description || "",
      stepsToVerify: dataPayload.stepsTakenToVerifyFailure || "",
      serialNumber: caseData.serialNumber || dataPayload.serialNumber || "",
      partNumber: caseData.partNumber || dataPayload.partNumber || "",
      caseReferenceNumber,
      files: shared.attachments,
    },
    serviceContact,
  };
};
