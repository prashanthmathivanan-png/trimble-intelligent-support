const MAX_PRODUCT_DESCRIPTION_LENGTH = 20;
const MAX_SUBJECT_LENGTH = 36;

const SUBMITTING_COLORS = {
  REQUEST_TYPE: "#6A6E79",
  OTHER_COLUMNS: "#E0E1E9",
};

/**
 * Creates a styled span element with specified color
 * @param {string} text - Text content
 * @param {string} color - Text color
 * @returns {HTMLSpanElement} Styled span element
 */
const createColoredSpan = (text, color) => {
  const span = document.createElement("span");
  span.style.color = color;
  span.textContent = text;
  return span;
};

/**
 * Renders cell value with color based on isSubmitting state
 * @param {string} value - Cell value
 * @param {Object} row - Row data
 * @param {string} submittingColor - Color to use when isSubmitting is true
 * @returns {string|HTMLElement} Rendered cell content
 */
const renderWithSubmittingState = (value, row, submittingColor) => {
  const displayValue = value || "--";
  if (row?.isSubmitting) {
    return createColoredSpan(displayValue, submittingColor);
  }
  return displayValue;
};

export const dashboardColumns = [
  {
    id: "caseNumber",
    header: "Case #",
    accessor: "caseNumber",
    width: "10%",
    cellRenderer: (value, row) =>
      renderWithSubmittingState(value, row, SUBMITTING_COLORS.OTHER_COLUMNS),
  },
  {
    id: "requestType",
    header: "Request Type",
    accessor: "requestType",
    width: "10%",
    cellRenderer: (value, row) => {
      if (!value || value === "--") return "--";

      if (value === "Draft") {
        return createColoredSpan(value, "#E14942");
      }

      return renderWithSubmittingState(
        value,
        row,
        SUBMITTING_COLORS.REQUEST_TYPE,
      );
    },
  },
  {
    id: "status",
    header: "Status",
    accessor: "status",
    width: "5%",
    cellRenderer: (value, row) => {
      if (row?.isSubmitting) {
        return renderWithSubmittingState(
          value,
          row,
          SUBMITTING_COLORS.OTHER_COLUMNS,
        );
      }

      if (!value || value === "--") return "--";
      const statusConfig = {
        New: { color: "warning", label: "New" },
        "In-Progress": { color: "primary", label: "In-Progress" },
        Approved: { color: "success", label: "Approved" },
        Rejected: { color: "danger", label: "Rejected" },
        "Waiting On Customer": {
          color: "warning",
          label: "Waiting On Customer",
        },
        Escalated: { color: "danger", label: "Escalated" },
        Closed: { color: "tertiary", label: "Closed" },
      };

      const config = statusConfig[value] || {
        color: "tertiary",
        label: value,
      };

      const badge = document.createElement("modus-wc-badge");
      badge.color = config.color;
      badge.variant = "counter";
      badge.size = "sm";
      badge.textContent = config.label;
      badge.customClass = "status-badge";

      return badge;
    },
  },
  {
    id: "serialNumber",
    header: "Serial Number",
    accessor: "serialNumber",
    width: "5%",
    cellRenderer: (value, row) =>
      renderWithSubmittingState(value, row, SUBMITTING_COLORS.OTHER_COLUMNS),
  },
  {
    id: "partNumber",
    header: "Part Number",
    accessor: "partNumber",
    width: "8%",
    cellRenderer: (value, row) =>
      renderWithSubmittingState(value, row, SUBMITTING_COLORS.OTHER_COLUMNS),
  },
  {
    id: "contactEmail",
    header: "Contact Email",
    accessor: "contactEmail",
    width: "10%",
    cellRenderer: (value, row) =>
      renderWithSubmittingState(value, row, SUBMITTING_COLORS.OTHER_COLUMNS),
  },
  {
    id: "subject",
    header: "Subject",
    accessor: "subject",
    width: "20%",
    cellRenderer: (value, row) => {
      const displayValue =
        value && value.length > MAX_SUBJECT_LENGTH
          ? value.substring(0, MAX_SUBJECT_LENGTH) + "..."
          : value;

      return renderWithSubmittingState(
        displayValue,
        row,
        SUBMITTING_COLORS.OTHER_COLUMNS,
      );
    },
  },
  {
    id: "dateTime",
    header: "Submitted Date",
    accessor: "dateTime",
    width: "14%",
    cellRenderer: (value, row) => {
      if (row?.isSubmitting) {
        return createColoredSpan(value, SUBMITTING_COLORS.OTHER_COLUMNS);
      }

      if (value.includes("Edited")) {
        return createColoredSpan(value, "#6A6E79");
      }

      return value;
    },
  },
];
