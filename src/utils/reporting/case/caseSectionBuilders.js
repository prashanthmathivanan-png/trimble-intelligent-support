import { COLON_COLUMN_WIDTH, LABEL_COLUMN_WIDTH, TABLE_HEADER_FILL } from "../core/policyConfig";
import { formatPdfDateTime } from "../core/formatPdfDateTime";
import { formatPdfCurrency } from "../core/formatPdfCurrency";
import {
  EXPENSE_CURRENCY_KEYS,
  EXPENSE_SKIP_SCALAR_KEYS,
  PRIORITY_SECTION_KEYS,
  RESOLUTION_AMOUNT_FIELD_ORDER,
  SECTION_TITLES,
  SKIP_FIELD_KEYS,
  formatLabel,
} from "./fieldLabels";
import { getUiFieldsForSection, resolveUiFieldValue } from "./uiSectionFields";

const EMPTY_DISPLAY = "—";

/** Soft-wrap long unbroken tokens so pdfmake does not overflow the right margin. */
const enableSoftWrap = (value) => {
  const text = String(value ?? "");
  if (text.length < 40) return text;
  return text.replace(/(\S{24})/g, "$1\u200B");
};

const formatDisplayValue = (value) => {
  if (value == null || value === "") return EMPTY_DISPLAY;
  if (typeof value === "boolean") return value ? "Yes" : "No";
  if (Array.isArray(value)) {
    if (value.length === 0) return EMPTY_DISPLAY;
    if (value.every((item) => typeof item !== "object" || item == null)) {
      return value.map((item) => String(item)).join(", ");
    }
    return null;
  }
  if (typeof value === "object") return null;
  return String(value);
};

const looksLikeIsoDateTime = (value) =>
  typeof value === "string" && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(value);

const toDisplayText = (value) => {
  const display = formatDisplayValue(value);
  if (display == null) return null;
  if (looksLikeIsoDateTime(value)) {
    return formatPdfDateTime(value) || display;
  }
  return enableSoftWrap(display);
};

const formatCellValue = (row, column, currencyCode) => {
  const raw = row?.[column.key];
  if (column.currency || EXPENSE_CURRENCY_KEYS.has(column.key)) {
    const formatted = formatPdfCurrency(raw, currencyCode);
    if (formatted === "") return EMPTY_DISPLAY;
    return enableSoftWrap(formatted);
  }
  return enableSoftWrap(formatDisplayValue(raw) ?? EMPTY_DISPLAY);
};

/** Atlas-style Label : Value row with fixed column alignment and wrapping values. */
export const buildLabelValueRow = (label, value) => ({
  columns: [
    { width: LABEL_COLUMN_WIDTH, text: label, style: "label" },
    { width: COLON_COLUMN_WIDTH, text: ":", style: "colon" },
    {
      width: "*",
      text: enableSoftWrap(value),
      style: "value",
      alignment: "left",
    },
  ],
  columnGap: 4,
  margin: [0, 0, 0, 4],
});

const buildSimpleTable = (title, columns, rows, currencyCode = "") => {
  if (!rows?.length) return null;

  return {
    stack: [
      { text: title, style: "subSectionHeader" },
      {
        table: {
          headerRows: 1,
          widths: columns.map(() => "*"),
          dontBreakRows: false,
          body: [
            columns.map((column) => ({
              text: column.header,
              style: "tableHeader",
              fillColor: TABLE_HEADER_FILL,
            })),
            ...rows.map((row) =>
              columns.map((column) => ({
                text: formatCellValue(row, column, currencyCode),
                style: "tableCell",
              }))
            ),
          ],
        },
        layout: "lightHorizontalLines",
        margin: [0, 0, 0, 8],
      },
    ],
  };
};

const pushScalarField = (content, key, value, labelOverride) => {
  if (SKIP_FIELD_KEYS.has(key)) return;
  const display = toDisplayText(value);
  if (display == null) return;
  content.push(buildLabelValueRow(labelOverride || formatLabel(key), display));
};

const WARRANTY_PARTS_COLUMNS = [
  { key: "partNumber", header: "Part Number" },
  { key: "partDescription", header: "Description" },
  { key: "quantity", header: "Qty" },
  { key: "unitPrice", header: "Unit Price", currency: true },
  { key: "totalPartCost", header: "Total", currency: true },
  { key: "partReturn", header: "Return" },
];

const RMA_PARTS_COLUMNS = [
  { key: "partNumber", header: "Part Number" },
  { key: "partDescription", header: "Description" },
  { key: "quantity", header: "Qty" },
  { key: "unitPrice", header: "Unit Price", currency: true },
  { key: "totalPartCost", header: "Total", currency: true },
  { key: "partReturn", header: "Return" },
];

const WARRANTY_LABOR_COLUMNS = [
  { key: "requestedLabourHours", header: "Requested Hours" },
  { key: "actualLabourHours", header: "Actual Hours" },
  { key: "adjustedHours", header: "Adjusted Hours" },
  { key: "labourChargePerHour", header: "Rate", currency: true },
  { key: "adjustedAmount", header: "Amount", currency: true },
];

const RMA_LABOR_COLUMNS = [
  { key: "laborHours", header: "Labor Hours" },
  { key: "labourChargePerHour", header: "Rate", currency: true },
  { key: "totalLaborCost", header: "Total", currency: true },
];

const WARRANTY_CHARGES_COLUMNS = [
  { key: "expenseType", header: "Type" },
  { key: "price", header: "Price", currency: true },
  { key: "quantity", header: "Qty" },
  { key: "uom", header: "UOM" },
  { key: "total", header: "Total", currency: true },
];

const RMA_CHARGES_COLUMNS = [
  { key: "expenseType", header: "Type" },
  { key: "total", header: "Total", currency: true },
];

const buildExpensesContent = (expenses = {}, { isRma = false } = {}) => {
  const content = [];
  const currencyCode = expenses.accountRates?.currency || "";
  const uiFields = getUiFieldsForSection(isRma ? "rmaExpenses" : "expenses");
  const allowedScalars = uiFields
    ? new Set(
        uiFields.orderedIds.filter(
          (id) => id !== "partsTable" && id !== "laborTable" && id !== "chargesTable"
        )
      )
    : null;

  Object.entries(expenses).forEach(([key, value]) => {
    if (key === "partsTable" || key === "laborTable" || key === "chargesTable") return;
    if (EXPENSE_SKIP_SCALAR_KEYS.has(key)) return;
    if (allowedScalars && !allowedScalars.has(key)) return;
    pushScalarField(content, key, value, uiFields?.labels?.[key]);
  });

  const partsTable = buildSimpleTable(
    "Parts",
    isRma ? RMA_PARTS_COLUMNS : WARRANTY_PARTS_COLUMNS,
    expenses.partsTable,
    currencyCode
  );
  if (partsTable) content.push(partsTable);

  const laborTable = buildSimpleTable(
    "Labor",
    isRma ? RMA_LABOR_COLUMNS : WARRANTY_LABOR_COLUMNS,
    expenses.laborTable,
    currencyCode
  );
  if (laborTable) content.push(laborTable);

  const chargesTable = buildSimpleTable(
    "Other Charges",
    isRma ? RMA_CHARGES_COLUMNS : WARRANTY_CHARGES_COLUMNS,
    expenses.chargesTable,
    currencyCode
  );
  if (chargesTable) content.push(chargesTable);

  return content;
};

const buildResolutionContent = (resolution = {}) => {
  const content = [];
  const amountKeys = new Set(RESOLUTION_AMOUNT_FIELD_ORDER);

  Object.entries(resolution).forEach(([key, value]) => {
    if (amountKeys.has(key)) return;
    pushScalarField(content, key, value);
  });

  RESOLUTION_AMOUNT_FIELD_ORDER.forEach((key) => {
    if (!Object.prototype.hasOwnProperty.call(resolution, key)) return;
    pushScalarField(content, key, resolution[key]);
  });

  return content;
};

const buildServiceBulletinTable = (rows) => {
  if (!rows?.length) return null;

  const normalizedRows = rows.map((row) => ({
    serviceBulletinNumber: row.serviceBulletinNumber || row.externalId || "",
    overview: row.overview || row.bulletinOverview || "",
  }));

  return buildSimpleTable(
    "Service Bulletins",
    [
      { key: "serviceBulletinNumber", header: "Bulletin" },
      { key: "overview", header: "Overview" },
    ],
    normalizedRows
  );
};

const RETURN_ADDRESS_FIELDS = [
  ["recipientName", "Return Recipient"],
  ["addressLine1", "Address Line 1"],
  ["addressLine2", "Address Line 2"],
  ["city", "City"],
  ["state", "State"],
  ["postalCode", "Postal Code"],
  ["countryName", "Country"],
];

const pushReturnAddressFields = (content, returnAddress = {}) => {
  if (!returnAddress || typeof returnAddress !== "object") return false;

  let wroteField = false;
  RETURN_ADDRESS_FIELDS.forEach(([key, label]) => {
    const value = returnAddress[key];
    if (value == null || value === "") return;
    content.push(buildLabelValueRow(label, enableSoftWrap(String(value))));
    wroteField = true;
  });
  return wroteField;
};

const pushUiField = (content, sectionKey, sectionData, fieldId, label) => {
  const resolved = resolveUiFieldValue(sectionData, fieldId);
  if (!resolved) return;

  const { key, value } = resolved;
  if (SKIP_FIELD_KEYS.has(key)) return;

  if (
    key === "serviceBulletinTable" ||
    key === "serviceBulletins" ||
    fieldId === "serviceBulletin"
  ) {
    const rows = Array.isArray(value) ? value : null;
    const table = buildServiceBulletinTable(rows);
    if (table) content.push(table);
    return;
  }

  if (key.endsWith("Table") && Array.isArray(value)) {
    return;
  }

  if (sectionKey === "rmaRequestor" && fieldId === "returnAddress") {
    const wroteAddress = pushReturnAddressFields(content, value);
    if (!wroteAddress && sectionData.returnAddressInfo) {
      pushScalarField(
        content,
        "returnAddressInfo",
        sectionData.returnAddressInfo,
        label || "Return Address"
      );
    }
    return;
  }

  pushScalarField(content, key, value, label);
};

const buildSectionFields = (sectionKey, sectionData = {}, caseType = "") => {
  if (sectionKey === "expenses") {
    return buildExpensesContent(sectionData, { isRma: false });
  }

  if (sectionKey === "rmaExpenses") {
    return buildExpensesContent(sectionData, { isRma: true });
  }

  if (sectionKey === "resolution") {
    return buildResolutionContent(sectionData);
  }

  const content = [];
  const uiFields = getUiFieldsForSection(sectionKey, caseType);

  // Only render fields that exist in the UI field configs for this section.
  if (!uiFields) {
    return content;
  }

  uiFields.orderedIds.forEach((fieldId) => {
    pushUiField(content, sectionKey, sectionData, fieldId, uiFields.labels[fieldId]);
  });

  return content;
};

const getOrderedSectionEntries = (sections = {}) => {
  const entries = Object.entries(sections);
  const priority = [];
  const rest = [];

  PRIORITY_SECTION_KEYS.forEach((key) => {
    if (Object.prototype.hasOwnProperty.call(sections, key)) {
      priority.push([key, sections[key]]);
    }
  });

  entries.forEach(([key, value]) => {
    if (!PRIORITY_SECTION_KEYS.includes(key)) {
      rest.push([key, value]);
    }
  });

  return [...priority, ...rest];
};

const buildEmailMessages = (thread = {}) => {
  if (Array.isArray(thread.replies) && thread.replies.length > 0) {
    return thread.replies;
  }

  return [
    {
      fromAddress: thread.fromAddress || "",
      to: thread.to || "",
      subject: thread.subject || "",
      createdAt: thread.createdAt || "",
      body: thread.body || "",
    },
  ];
};

const pushEmailMessage = (content, message = {}, { withSpacing = false } = {}) => {
  if (withSpacing) {
    content.push({ text: " ", margin: [0, 6, 0, 2] });
  }

  content.push(buildLabelValueRow("From", message.fromAddress || EMPTY_DISPLAY));
  content.push(buildLabelValueRow("To", message.to || EMPTY_DISPLAY));
  content.push(
    buildLabelValueRow(
      "Date",
      message.createdAt ? formatPdfDateTime(message.createdAt) || message.createdAt : EMPTY_DISPLAY
    )
  );
  content.push(buildLabelValueRow("Subject", message.subject || EMPTY_DISPLAY));
  content.push(buildLabelValueRow("Body", message.body || EMPTY_DISPLAY));
};

/**
 * Builds pdfmake content blocks from a normalized export model (Atlas section style).
 */
export const buildCasePdfSections = (exportModel = {}) => {
  const content = [];
  const { sections = {}, comments = [], emails = [], caseType = "" } = exportModel;

  getOrderedSectionEntries(sections).forEach(([sectionKey, sectionData]) => {
    if (!sectionData || typeof sectionData !== "object") return;
    const fields = buildSectionFields(sectionKey, sectionData, caseType);
    if (!fields.length) return;

    content.push({
      text: SECTION_TITLES[sectionKey] || formatLabel(sectionKey),
      style: "sectionHeader",
    });
    content.push(...fields);
  });

  if (Array.isArray(comments) && comments.length > 0) {
    content.push({
      text: "Comments",
      style: "sectionHeader",
      pageBreak: content.length ? "before" : undefined,
    });
    comments.forEach((comment, index) => {
      content.push(buildLabelValueRow("Author", comment.author || "Unknown"));
      if (comment.createdAt) {
        content.push(
          buildLabelValueRow("Date", formatPdfDateTime(comment.createdAt) || comment.createdAt)
        );
      }
      content.push(buildLabelValueRow("Comment", comment.text || EMPTY_DISPLAY));
      if (index < comments.length - 1) {
        content.push({ text: " ", margin: [0, 4, 0, 4] });
      }
    });
  } else if (Array.isArray(comments) && exportModel.includeComments) {
    content.push({
      text: "Comments",
      style: "sectionHeader",
      pageBreak: content.length ? "before" : undefined,
    });
    content.push({ text: "No comments for this case.", style: "value", margin: [0, 0, 0, 8] });
  }

  if (Array.isArray(emails) && emails.length > 0) {
    content.push({
      text: "Emails",
      style: "sectionHeader",
      pageBreak: content.length ? "before" : undefined,
    });

    let isFirstMessage = true;
    emails.forEach((thread) => {
      buildEmailMessages(thread).forEach((message) => {
        pushEmailMessage(content, message, { withSpacing: !isFirstMessage });
        isFirstMessage = false;
      });
    });
  } else if (Array.isArray(emails) && exportModel.includeEmails) {
    content.push({
      text: "Emails",
      style: "sectionHeader",
      pageBreak: content.length ? "before" : undefined,
    });
    content.push({ text: "No emails for this case.", style: "value", margin: [0, 0, 0, 8] });
  }

  return content;
};
