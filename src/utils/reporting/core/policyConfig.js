/**
 * Shared PDF policy / letterhead configuration for reporting exports.
 */

export const FOOTER_PROGRAM_NOTICE =
  "TIS is a Trimble Dealer Support Portal. Case Reports are generated from the TIS Portal owned by Trimble Inc. Only Trimble Authorized Users can generate Case Reports for Trimble customers with the TIS Application.";

export const COPYRIGHT_NOTICE =
  "© 2026, Trimble Inc. All rights reserved. Trimble and the Globe & Triangle logo are trademarks of Trimble Inc. registered in the United States and in other countries. All other trademarks are the property of their respective owners.";

export const TRIMBLE_BLUE = "#0063A3";

export const LABEL_COLOR = "#000000";
export const VALUE_COLOR = "#000000";
export const FOOTER_GREY = "#757575";
export const TABLE_HEADER_FILL = "#F2F2F2";

export const LABEL_COLUMN_WIDTH = 160;
export const COLON_COLUMN_WIDTH = 12;

/** Top margin leaves room for the repeating logo header; bottom for the TIS footer. */
export const PAGE_MARGINS = [40, 72, 40, 96];
export const HEADER_MARGIN = [40, 12, 40, 0];
export const FOOTER_MARGIN = [40, 0, 40, 12];
export const LOGO_WIDTH = 110;

/** Content width for LETTER portrait (~612 - 80 margins). */
export const PORTRAIT_CONTENT_WIDTH = 515;
/** Content width for LETTER landscape (~792 - 80 margins). */
export const LANDSCAPE_CONTENT_WIDTH = 712;

export const BODY_DEFAULT_STYLE = {
  font: "OpenSans",
  fontSize: 10,
  color: VALUE_COLOR,
};

export const DOCUMENT_STYLES = {
  documentTitle: {
    font: "OpenSans",
    fontSize: 16,
    bold: true,
    color: TRIMBLE_BLUE,
    alignment: "center",
    margin: [0, 4, 0, 8],
  },
  metaLine: {
    font: "OpenSans",
    fontSize: 9,
    color: LABEL_COLOR,
    margin: [0, 0, 0, 3],
  },
  sectionHeader: {
    font: "OpenSans",
    fontSize: 12,
    bold: true,
    color: TRIMBLE_BLUE,
    margin: [0, 14, 0, 8],
  },
  subSectionHeader: {
    font: "OpenSans",
    fontSize: 9,
    bold: true,
    color: LABEL_COLOR,
    margin: [0, 8, 0, 4],
  },
  label: {
    font: "OpenSans",
    fontSize: 9,
    color: LABEL_COLOR,
  },
  colon: {
    font: "OpenSans",
    fontSize: 9,
    color: LABEL_COLOR,
  },
  value: {
    font: "OpenSans",
    fontSize: 9,
    color: VALUE_COLOR,
  },
  tableHeader: {
    font: "OpenSans",
    fontSize: 9,
    bold: true,
    color: LABEL_COLOR,
  },
  tableCell: {
    font: "OpenSans",
    fontSize: 9,
    color: VALUE_COLOR,
  },
  footerLegal: {
    font: "OpenSans",
    fontSize: 8,
    color: FOOTER_GREY,
    alignment: "center",
  },
};
