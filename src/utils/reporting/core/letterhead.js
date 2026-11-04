import {
  COPYRIGHT_NOTICE,
  FOOTER_MARGIN,
  FOOTER_PROGRAM_NOTICE,
  HEADER_MARGIN,
  LANDSCAPE_CONTENT_WIDTH,
  LOGO_WIDTH,
  PORTRAIT_CONTENT_WIDTH,
  TRIMBLE_BLUE,
} from "./policyConfig";

/**
 * @param {"portrait"|"landscape"} [pageOrientation]
 * @returns {number}
 */
export const getContentWidth = (pageOrientation = "portrait") =>
  pageOrientation === "landscape" ? LANDSCAPE_CONTENT_WIDTH : PORTRAIT_CONTENT_WIDTH;

/**
 * Trimble logo for the repeating page header on every page.
 * @param {{ includeLogo?: boolean }} [options]
 */
export const buildLogoHeader = ({ includeLogo = true } = {}) => {
  if (!includeLogo) {
    return { text: "", margin: HEADER_MARGIN };
  }

  return {
    image: "trimbleLogo",
    width: LOGO_WIDTH,
    margin: HEADER_MARGIN,
    alignment: "left",
  };
};

/**
 * Centered TIS program notice, copyright, and page numbers for the repeating footer.
 * @param {number} currentPage
 * @param {number} pageCount
 */
export const buildDocumentFooter = (currentPage, pageCount) => ({
  stack: [
    {
      text: FOOTER_PROGRAM_NOTICE,
      style: "footerLegal",
    },
    {
      text: COPYRIGHT_NOTICE,
      style: "footerLegal",
      margin: [0, 4, 0, 0],
    },
    {
      text: `Page ${currentPage} of ${pageCount}`,
      style: "footerLegal",
      margin: [0, 4, 0, 0],
    },
  ],
  margin: FOOTER_MARGIN,
});

/**
 * Builds the title/meta masthead block (logo lives in the page header).
 * @param {object} options
 * @param {string} [options.title]
 * @param {Array<object>} [options.metaRows] - pdfmake nodes (e.g. label:value rows)
 * @param {Record<string, string>} [options.images] - unused; kept for call-site compat
 * @param {"portrait"|"landscape"} [options.pageOrientation]
 * @returns {Array<object>}
 */
export const buildMasthead = ({ title = "", metaRows = [], pageOrientation = "portrait" } = {}) => {
  const titleBlock = [];

  if (title) {
    titleBlock.push({ text: title, style: "documentTitle" });
  }

  return [
    {
      stack: [...titleBlock, ...metaRows],
      margin: [0, 0, 0, 8],
    },
    {
      canvas: [
        {
          type: "line",
          x1: 0,
          y1: 0,
          x2: getContentWidth(pageOrientation),
          y2: 0,
          lineWidth: 0.5,
          lineColor: TRIMBLE_BLUE,
        },
      ],
      margin: [0, 0, 0, 12],
    },
  ];
};
