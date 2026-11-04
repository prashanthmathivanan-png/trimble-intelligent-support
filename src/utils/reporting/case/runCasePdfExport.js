import { downloadPdf } from "../adapters/pdfmakeAdapter";
import { buildCasePdfDocument } from "./casePdfDocument";
import { fetchCasePdfComments, fetchCasePdfEmails } from "./fetchCaseSideData";
import { normalizeFromTicketData } from "./normalizeCaseModel";

export const DEFAULT_CASE_PDF_INCLUDE = {
  caseData: true,
  comments: false,
  emails: false,
};

const resolveFileName = (exportModel) => {
  const id = exportModel.documentId || "unknown";
  return `Case-${id}.pdf`;
};

/**
 * Downloads a PDF for a normalized export model.
 * Logo/fonts are loaded inside the pdfmake adapter.
 * @param {object} exportModel
 */
export const downloadCasePdfFromModel = async (exportModel) => {
  const docDefinition = buildCasePdfDocument(exportModel, { includeLogo: true });
  return downloadPdf(docDefinition, resolveFileName(exportModel));
};

/**
 * View Case entry: normalize ticketData, optionally fetch comments/emails, then download.
 *
 * @param {object} options
 * @param {object} options.ticketData
 * @param {string} options.caseType
 * @param {string} options.caseId
 * @param {{ caseData?: boolean, comments?: boolean, emails?: boolean }} [options.include]
 */
export const runCasePdfExport = async ({
  ticketData,
  caseType,
  caseId,
  include = DEFAULT_CASE_PDF_INCLUDE,
} = {}) => {
  const includeOptions = {
    ...DEFAULT_CASE_PDF_INCLUDE,
    ...include,
  };

  if (!includeOptions.caseData && !includeOptions.comments && !includeOptions.emails) {
    throw new Error("Select at least one section to export.");
  }

  const resolvedCaseId = caseId || ticketData?.caseNumber || "";

  let exportModel = normalizeFromTicketData(
    {
      ...ticketData,
      caseNumber: ticketData?.caseNumber || resolvedCaseId || "",
    },
    caseType
  );

  if (!exportModel.documentId && resolvedCaseId) {
    exportModel.documentId = resolvedCaseId;
    exportModel.title = exportModel.title.includes("#")
      ? exportModel.title
      : `${exportModel.title} #${resolvedCaseId}`;
  }

  if (!includeOptions.caseData) {
    exportModel = {
      ...exportModel,
      sections: {},
    };
  }

  exportModel.includeComments = includeOptions.comments;
  exportModel.includeEmails = includeOptions.emails;

  const [comments, emails] = await Promise.all([
    includeOptions.comments ? fetchCasePdfComments(resolvedCaseId) : Promise.resolve([]),
    includeOptions.emails ? fetchCasePdfEmails(resolvedCaseId) : Promise.resolve([]),
  ]);
  exportModel.comments = comments;
  exportModel.emails = emails;

  return downloadCasePdfFromModel(exportModel);
};
