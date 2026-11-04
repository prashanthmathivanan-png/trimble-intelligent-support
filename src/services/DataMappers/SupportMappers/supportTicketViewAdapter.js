import { CASE_TYPES } from "../../../enums/caseTypes";
import { convertDateFormat } from "../../../utils/DateUtils/dateUtils";
import { mapDraftResponseToFormData } from "./supportTicketMapper";

const EMPTY_VIEW_DATA = {
  caseType: CASE_TYPES.SUPPORT_TICKET,
  basicInformation: {},
  problem: {},
  contact: {},
};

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

const flattenCasePayload = (caseData, dataPayload) => ({
  ...dataPayload,
  subject: caseData.subject || dataPayload.subject || "",
  description: caseData.description || dataPayload.description || "",
  serialNumber: caseData.serialNumber || dataPayload.serialNumber,
  partNumber: caseData.partNumber || dataPayload.partNumber,
  contactName: dataPayload.contactName || caseData.contactName || "",
  contactEmail: dataPayload.contactEmail || caseData.contactEmail || "",
  contactDetails: dataPayload.contactDetails || "",
  distributionPartnerId:
    dataPayload.distributionPartnerId || dataPayload.distributionPartnerID || "",
  distributionPartnerDetails: dataPayload.distributionPartnerDetails || "",
});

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
  isCaseTransferred: caseData.isCaseTransferred === true || dataPayload.isCaseTransferred === true,
  attachments: mapAttachments(caseData.attachments || []),
  totalAttachments: caseData.totalAttachments || 0,
  meta: caseData.meta || {},
  resolution: {
    dateApprovedAndClosed: convertDateFormat(dataPayload.closedDate, "dd month yyyy") || "N/A",
    additionalComments: dataPayload.resolution || "-",
  },
});

const buildContact = (formContact, caseData, dataPayload) => {
  const distributionPartnerAddress = String(dataPayload.distributionPartnerAddress || "").trim();

  return {
    ...formContact,
    distributionPartner:
      dataPayload.distributionPartnerName || formContact.distributionPartner || "",
    distributionPartnerAccountId:
      dataPayload.distributionPartnerID ||
      dataPayload.distributionPartnerId ||
      formContact.distributionPartnerAccountId ||
      "",
    distributionPartnerInfo:
      distributionPartnerAddress || formContact.distributionPartnerInfo || "",
    contact: dataPayload.contactName || formContact.contact || caseData.contactEmail || "",
    contactInfo: formContact.contactInfo || caseData.contactEmail || "",
  };
};

export const mapSupportTicketCaseToViewData = (caseData) => {
  if (!caseData) {
    return EMPTY_VIEW_DATA;
  }

  const dataPayload = parseCaseDataPayload(caseData.data);
  const shared = buildCommonViewPayload(caseData, dataPayload);
  const formSections = mapDraftResponseToFormData(
    flattenCasePayload(caseData, dataPayload),
    caseData.attachments
  );
  const problemAttachments = formSections.problem?.attachments || [];
  const problemFiles = problemAttachments.length > 0 ? problemAttachments : shared.attachments;

  return {
    ...shared,
    caseType: CASE_TYPES.SUPPORT_TICKET,
    basicInformation: formSections.basicInformation,
    problem: {
      ...formSections.problem,
      files: problemFiles,
    },
    contact: buildContact(formSections.contact || {}, caseData, dataPayload),
  };
};
