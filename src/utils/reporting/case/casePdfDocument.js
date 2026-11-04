import { BODY_DEFAULT_STYLE, DOCUMENT_STYLES, PAGE_MARGINS } from "../core/policyConfig";
import { formatPdfDateTime } from "../core/formatPdfDateTime";
import { buildDocumentFooter, buildLogoHeader, buildMasthead } from "../core/letterhead";
import { buildCasePdfSections, buildLabelValueRow } from "./caseSectionBuilders";

const buildCaseMetaRows = (exportModel = {}) => {
  const { statusLabel, meta = {}, documentId } = exportModel;
  const metaRows = [];

  if (statusLabel) {
    metaRows.push(buildLabelValueRow("Status", statusLabel));
  }
  if (documentId) {
    metaRows.push(buildLabelValueRow("Case number", documentId));
  }
  if (meta.origin) {
    metaRows.push(buildLabelValueRow("Origin", meta.origin));
  }
  if (meta.mtpCaseNumber) {
    metaRows.push(buildLabelValueRow("MTP #", meta.mtpCaseNumber));
  }
  if (meta.submittedAt) {
    metaRows.push(
      buildLabelValueRow("Submitted", formatPdfDateTime(meta.submittedAt) || meta.submittedAt)
    );
  }
  metaRows.push(buildLabelValueRow("Exported", formatPdfDateTime(new Date())));

  return metaRows;
};

/**
 * Builds a pdfmake document definition from a normalized export model.
 * Logo bytes are injected by the pdfmake adapter; pass includeLogo to control the header.
 * @param {object} exportModel
 * @param {{ images?: Record<string, string>, includeLogo?: boolean }} [options]
 */
export const buildCasePdfDocument = (exportModel = {}, options = {}) => {
  const images = options.images || {};
  const includeLogo = options.includeLogo ?? Boolean(images.trimbleLogo);

  return {
    pageSize: "LETTER",
    pageOrientation: "portrait",
    pageMargins: PAGE_MARGINS,
    defaultStyle: BODY_DEFAULT_STYLE,
    styles: DOCUMENT_STYLES,
    images,
    header: () => buildLogoHeader({ includeLogo }),
    footer: (currentPage, pageCount) => buildDocumentFooter(currentPage, pageCount),
    content: [
      ...buildMasthead({
        title: exportModel.title,
        metaRows: buildCaseMetaRows(exportModel),
        pageOrientation: "portrait",
      }),
      ...buildCasePdfSections(exportModel),
    ],
  };
};
