/**
 * Service Parts Support Draft Mapper
 *
 * Maps Service Parts Support form sections to/from backend draft payloads.
 * Standalone case type — not a Service Support subflow.
 */

import {
  removeEmptyValues,
  extractEmail,
  buildDistributionPartnerDetails,
  buildContactDetails,
  parseContactDetails,
} from "../mapperValueUtils";

const mapServicePartsToRequest = (serviceParts) => {
  if (!serviceParts) return undefined;
  if (typeof serviceParts === "string") {
    const trimmed = serviceParts.trim();
    return trimmed || undefined;
  }
  if (!Array.isArray(serviceParts) || serviceParts.length === 0) return undefined;

  return serviceParts
    .map((part) => {
      if (typeof part === "string") return part.trim();
      return part?.partNumber || part?.servicePartNumber || part?.id || "";
    })
    .filter(Boolean);
};

const mapServicePartsFromResponse = (serviceParts) => {
  if (!serviceParts) return [];
  if (typeof serviceParts === "string") {
    return serviceParts
      .split(/[,;\n]+/)
      .map((part) => part.trim())
      .filter(Boolean)
      .map((partNumber) => ({ id: partNumber, partNumber }));
  }
  if (!Array.isArray(serviceParts)) return [];

  return serviceParts
    .map((part) => {
      if (typeof part === "string") {
        const partNumber = part.trim();
        return partNumber ? { id: partNumber, partNumber } : null;
      }
      const partNumber = part?.partNumber || part?.servicePartNumber || part?.id || "";
      if (!partNumber) return null;
      return { id: part?.id || partNumber, partNumber };
    })
    .filter(Boolean);
};

export const mapServicePartsSupportFormToRequest = (formData) => {
  if (!formData) return {};

  const requestTypeSection = formData.servicePartsRequestType || {};
  const contactSection = formData.serviceContact || {};
  const problemSection = formData.servicePartsSupportProblem || {};
  const contactDetails = buildContactDetails(contactSection);

  const requestBody = {
    reason: requestTypeSection.reason || "",
    orderReferenceType: problemSection.orderReferenceType || "",
    orderReferenceNumber: problemSection.orderReferenceNumber || "",
    serviceParts: mapServicePartsToRequest(problemSection.serviceParts),
    subject: problemSection.subject || "",
    description: problemSection.description || "",
    contactName: contactSection.contact || "",
    contactDetails,
    contactEmail: extractEmail(contactDetails),
    distributionPartnerID: contactSection.distributionPartnerAccountId || "",
    distributionPartnerDetails: buildDistributionPartnerDetails(contactSection),
  };

  return removeEmptyValues(requestBody) || {};
};

export const mapServicePartsSupportResponseToForm = (draftData, attachments) => {
  if (!draftData) {
    return {
      servicePartsRequestType: {},
      serviceContact: {},
      servicePartsSupportProblem: {},
    };
  }

  const problemAttachments = (attachments || [])
    .filter((attachment) => {
      const section = attachment.meta?.section || "";
      return (
        section === "servicePartsSupportProblem" ||
        section === "attachments" ||
        section === "problem"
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
  };

  return {
    servicePartsRequestType: {
      reason: draftData.reason || "",
    },
    serviceContact,
    servicePartsSupportProblem: {
      orderReferenceType: draftData.orderReferenceType || "",
      orderReferenceNumber: draftData.orderReferenceNumber || "",
      serviceParts: mapServicePartsFromResponse(draftData.serviceParts),
      subject: draftData.subject || "",
      description: draftData.description || "",
      files: problemAttachments,
    },
  };
};
