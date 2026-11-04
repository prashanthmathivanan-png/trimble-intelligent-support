/**
 * Service Support Draft Mapper
 *
 * Maps Service Support form sections to/from backend draft payloads.
 * Supports both Administrative Assistance and Repair Assistance flows.
 */

const extractEmail = (contactDetails) => {
  if (!contactDetails) return "";
  const emailMatch = String(contactDetails).match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i);
  return emailMatch?.[0] || "";
};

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

const normalizeCaseReferenceNumber = (rawCaseRefs) => {
  if (Array.isArray(rawCaseRefs)) {
    return rawCaseRefs
      .map((ref) => (typeof ref === "string" ? ref : ref?.caseReference || ref?.id || ""))
      .filter(Boolean);
  }
  if (rawCaseRefs) {
    return [String(rawCaseRefs)];
  }
  return [];
};

const buildDistributionPartnerDetails = (serviceContact) => {
  const partnerName = serviceContact?.distributionPartner?.trim() || "";
  const partnerInfo = serviceContact?.distributionPartnerInfo?.trim() || "";
  if (partnerName && partnerInfo) {
    return `${partnerName}\n${partnerInfo}`;
  }
  return partnerName || partnerInfo || "";
};

const buildContactDetails = (serviceContact) => {
  const contactName = serviceContact?.contact?.trim() || "";
  const contactInfo = serviceContact?.contactInfo?.trim() || "";
  if (!contactName) return contactInfo;
  if (!contactInfo) return contactName;

  const firstLine = contactInfo.split("\n")[0]?.trim() || "";
  const hasExactNameHeader = firstLine.toLowerCase() === contactName.toLowerCase();
  if (hasExactNameHeader) return contactInfo;

  return `${contactName}\n${contactInfo}`;
};

const parseContactDetails = (rawContactDetails) => {
  const normalized = (rawContactDetails || "").trim();
  if (!normalized) {
    return { contactName: "", contactInfo: "" };
  }

  const lines = normalized
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);

  if (lines.length === 0) {
    return { contactName: "", contactInfo: "" };
  }

  const firstLine = lines[0];
  const firstLineHasEmail = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i.test(firstLine);
  if (firstLineHasEmail) {
    return { contactName: "", contactInfo: normalized };
  }

  return {
    contactName: firstLine,
    contactInfo: lines.slice(1).join("\n"),
  };
};

const hasOwn = (obj, key) => Object.prototype.hasOwnProperty.call(obj || {}, key);

const resolveIdentifierFromSections = ({ productSection, problemSection, fieldName }) => {
  // In Repair Assistance, repairProductInfo is the source of truth for serial/part.
  // If the user clears the value there, we must not fall back to stale problem values.
  if (hasOwn(productSection, fieldName)) {
    return productSection?.[fieldName] || "";
  }

  return problemSection?.[fieldName] || "";
};

export const mapServiceSupportFormToRequest = (formData, _caseType, options = {}) => {
  if (!formData) return {};

  const problemSection = formData.serviceProblem || formData.repairProblem || {};
  const productSection = formData.repairProductInfo || {};
  const contactSection = formData.serviceContact || {};

  const caseReferenceNumber = normalizeCaseReferenceNumber(
    problemSection.caseReferenceNumber || productSection.caseReferenceNumber || []
  );
  const contactDetails = buildContactDetails(contactSection);

  const requestBody = {
    routeType: options?.recordType || contactSection?.routeType || "",
    subject: problemSection.subject || "",
    description: problemSection.description || "",
    stepsTakenToVerifyFailure: problemSection.stepsToVerify || "",
    symptom: problemSection.symptom || "",
    failure: problemSection.failure || "",
    productDescription:
      problemSection.productDescription ||
      productSection.productDescription ||
      productSection.productName ||
      "",
    atlasCaseNumber: problemSection.atlasCaseNumber || problemSection.atlasCase || "",
    serialNumber: resolveIdentifierFromSections({
      productSection,
      problemSection,
      fieldName: "serialNumber",
    }),
    partNumber: resolveIdentifierFromSections({
      productSection,
      problemSection,
      fieldName: "partNumber",
    }),
    caseReferenceNumber,
    contactName: contactSection.contact || "",
    contactDetails,
    contactEmail: extractEmail(contactDetails),
    distributionPartnerID: contactSection.distributionPartnerAccountId || "",
    distributionPartnerDetails: buildDistributionPartnerDetails(contactSection),
  };

  return removeEmptyValues(requestBody) || {};
};

export const mapServiceSupportResponseToForm = (draftData, attachments) => {
  if (!draftData) {
    return {
      serviceProblem: {},
      serviceContact: {},
      repairProblem: {},
      repairProductInfo: {},
    };
  }

  const caseReferenceNumber = Array.isArray(draftData.caseReferenceNumber)
    ? draftData.caseReferenceNumber
    : draftData.caseReferenceNumber
      ? [draftData.caseReferenceNumber]
      : [];

  const problemAttachments = (attachments || [])
    .filter((attachment) => {
      const section = attachment.meta?.section || "";
      return (
        section === "serviceProblem" || section === "repairProblem" || section === "attachments"
      );
    })
    .map((attachment) => ({
      attachmentId: attachment.attachmentId || "",
      fileName: attachment.fileName || "",
      contentType: attachment.contentType || "",
      syncStatus: attachment.syncStatus || "",
      syncError: attachment.syncError || null,
      meta: attachment.meta || {},
    }));

  const parsedContactDetails = parseContactDetails(draftData.contactDetails || "");

  const serviceContact = {
    contact:
      draftData.contactName || parsedContactDetails.contactName || draftData.contactEmail || "",
    contactInfo:
      parsedContactDetails.contactInfo || draftData.contactDetails || draftData.contactEmail || "",
    distributionPartner:
      draftData.distributionPartnerName ||
      (draftData.distributionPartnerDetails
        ? draftData.distributionPartnerDetails.split("\n")[0].trim()
        : ""),
    distributionPartnerAccountId:
      draftData.distributionPartnerId || draftData.distributionPartnerID || "",
    distributionPartnerInfo: draftData.distributionPartnerDetails
      ? draftData.distributionPartnerDetails.split("\n").slice(1).join("\n").trim()
      : "",
    routeType: draftData.routeType || "",
  };

  return {
    serviceProblem: {
      subject: draftData.subject || "",
      description: draftData.description || "",
      stepsToVerify: draftData.stepsTakenToVerifyFailure || "",
      serialNumber: draftData.serialNumber || "",
      partNumber: draftData.partNumber || "",
      productDescription: draftData.productDescription || "",
      atlasCaseNumber: draftData.atlasCaseNumber || draftData.atlasCase || "",
      symptom: draftData.symptom || "",
      failure: draftData.failure || "",
      caseReferenceNumber,
      files: problemAttachments,
    },
    serviceContact,
    repairProblem: {
      subject: draftData.subject || "",
      description: draftData.description || "",
      stepsToVerify: draftData.stepsTakenToVerifyFailure || "",
      serialNumber: draftData.serialNumber || "",
      partNumber: draftData.partNumber || "",
      symptom: draftData.symptom || "",
      failure: draftData.failure || "",
      atlasCase: draftData.atlasCaseNumber || draftData.atlasCase || "",
      productDescription: draftData.productDescription || "",
      caseReferenceNumber,
      files: problemAttachments,
    },
    repairProductInfo: {
      serialNumber: draftData.serialNumber || "",
      partNumber: draftData.partNumber || "",
      productName: draftData.productDescription || "",
      productDescription: draftData.productDescription || "",
      symptoms: Array.isArray(draftData.symptoms) ? draftData.symptoms : [],
      caseReferenceNumber,
    },
  };
};
