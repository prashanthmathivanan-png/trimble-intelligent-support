/**
 * Configuration for Parts Table and Charges Table in Expenses section
 * This file defines the table columns and their rendering logic
 */

import { REQUEST_REASONS } from "../../../../enums/requestReasons";
import { toReturnPartLabel } from "../../../../services/DataMappers/draftDataMapper";
import { validateAttachmentFile } from "../../../../policies/attachmentPolicy";

/**
 * Helper function to get currency symbol
 * @param {string} currency - Currency code (e.g., "USD", "EUR")
 * @returns {string} Currency symbol
 */
const getCurrencySymbol = (currency) => {
  const symbols = {
    AUD: "A$",
    BRL: "R$",
    CHF: "₣",
    CNY: "¥",
    EUR: "€",
    GBP: "£",
    INR: "₹",
    JPY: "¥",
    NZD: "NZ$",
    USD: "$",
    ZAR: "R",
  };
  return symbols[currency] || "";
};

/**
 * Column definitions for the Parts table
 * Columns: #, Part Number, Part Description, Quantity, Price, Requested Total Amount, Return, Part Labour Hours, Type, Actions
 * @param {string} currency - Currency code from account rates API
 */
export const getPartsTableColumns = (currency = "") => {
  const currencySymbol = getCurrencySymbol(currency);

  return [
    {
      accessor: "partNumber",
      header: "Part Number",
      width: "110px",
      editable: false,
    },
    {
      accessor: "partDescription",
      header: "Part Description",
      width: "150px",
      editable: false,
    },
    {
      accessor: "quantity",
      header: "Qty",
      width: "60px",
      editable: true,
      inputType: "number",
      min: 1,
      fieldMessage: (value) => {
        if (value === null || value === undefined || value === "") {
          return { type: "error", text: "Quantity must be greater than 0" };
        }
        const numValue = Number(value);
        if (Number.isNaN(numValue)) {
          return { type: "error", text: "Quantity must be a valid number" };
        }
        if (numValue <= 0) {
          return { type: "error", text: "Quantity must be greater than 0" };
        }
        return null;
      },
    },
    {
      accessor: "unitPrice",
      header: "Price",
      width: "60px",
      editable: false,
      render: (value) => {
        return `${currencySymbol}${parseFloat(value || 0).toFixed(2)}`;
      },
    },
    {
      accessor: "requestedTotalAmount",
      header: "Req. Amt",
      width: "80px",
      editable: false,
      render: (value, row) => {
        const parsedQuantity = parseFloat(row.quantity);
        const quantity =
          row.quantity === null ||
          row.quantity === undefined ||
          row.quantity === "" ||
          Number.isNaN(parsedQuantity)
            ? 1
            : parsedQuantity;
        const total = quantity * (row.unitPrice || 0);
        const formatted = `${currencySymbol}${total.toFixed(2)}`;
        return formatted;
      },
    },
    {
      accessor: "partReturn",
      header: "Return",
      width: "60px",
      editable: false,
    },
    {
      accessor: "partLabourHours",
      header: "Labor Hrs",
      width: "80px",
      editable: false,
    },
    {
      accessor: "partType",
      header: "Type",
      width: "100px",
      editable: false,
    },
  ];
};

/**
 * Transform selected parts from modal to table rows
 * Maps from new API structure to table format
 * @param {Array} selectedParts - Parts selected from the modal
 * @returns {Array} Transformed parts for table display
 */
export const transformPartsFromModal = (selectedParts) => {
  return selectedParts.map((part) => ({
    id: part.id || part.servicePartNumber || `part-${Date.now()}-${Math.random()}`,
    partNumber: part.partNumber || part.servicePartNumber || "",
    partDescription: part.partDescription || "",
    quantity: 1, // Default quantity
    unitPrice: 0, // No unit price in new API structure
    requestedTotalAmount: 0, // Will be calculated
    partReturn: toReturnPartLabel(part.partReturn),
    partLabourHours: part.partLabourHours || 0,
    partType: part.partType || "",
    globalBusinessArea: part.globalBusinessArea || "",
    businessArea: part.businessArea || "",
    serviceType: part.serviceType || "",
    servicePart: part.servicePart || "",
    accessory: part.accessory || "None",
    isMultiPack: part.isMultiPack || false,
    multiPackQuantity: part.multiPackQuantity || 1,
  }));
};

/**
 * Column definitions for the Parts search modal
 */
export const partsModalColumns = [
  {
    id: "partNumber",
    header: "Part Number",
    accessor: "partNumber",
    width: "150px",
  },
  {
    id: "partDescription",
    header: "Description",
    accessor: "partDescription",
    width: "300px",
  },
  {
    id: "globalBusinessArea",
    header: "GS Business Area",
    accessor: "globalBusinessArea",
    width: "100px",
  },
  {
    id: "businessArea",
    header: "Business Area",
    accessor: "businessArea",
    width: "100px",
  },
  {
    id: "partLabourHours",
    header: "Part Labor Hours",
    accessor: "partLabourHours",
    width: "80px",
    cellRenderer: (value) => {
      return value ? String(value) : "-";
    },
  },
  {
    id: "partType",
    header: "Part Type",
    accessor: "partType",
    width: "120px",
    cellRenderer: (value) => {
      return value ? String(value) : "-";
    },
  },
  {
    id: "partReturn",
    header: "Part Return",
    accessor: "partReturn",
    width: "100px",
    cellRenderer: (value) => {
      return value ? String(value) : "-";
    },
  },
  {
    id: "serviceType",
    header: "Service Type",
    accessor: "serviceType",
    width: "100px",
    cellRenderer: (value) => {
      return value ? String(value) : "-";
    },
  },
  {
    id: "accessory",
    header: "Accessory",
    accessor: "accessory",
    width: "100px",
    cellRenderer: (value) => {
      return value ? String(value) : "-";
    },
  },
  {
    id: "isMultiPack",
    header: "Is MultiPack",
    accessor: "isMultiPack",
    width: "100px",
    cellRenderer: (value) => {
      return value ? "Is MultiPack" : "No";
    },
  },
  {
    id: "multiPackQuantity",
    header: "MultiPack Qty",
    accessor: "multiPackQuantity",
    width: "100px",
  },
];

/**
 * Column definitions for the Charges table
 * Columns: #, Type, Price, Attachments, Quantity, UOM, Total, Adjusted Amount, Actions
 * @param {string} currency - Currency code from account rates API
 * @param {Object} machineState - XState machine state for accessing form data
 * @param {Function} handleDownloadAttachment - Handler function for downloading attachments
 */
export const getChargesTableColumns = (
  currency = "",
  machineState = {},
  handleDownloadAttachment = null
) => {
  const currencySymbol = getCurrencySymbol(currency);
  const freightAllowance =
    machineState?.context?.formData?.expenses?.accountRates?.maxFreightAllowance;
  const isCaseData = machineState?.context?.formData?.isCaseData || false;

  return [
    {
      accessor: "expenseType",
      header: "Type",
      editable: true,
      inputType: "select",
      options: [
        { value: "", label: "" },
        { value: "Freight", label: "Freight" },
        { value: "Duty", label: "Duty" },
        { value: "Other", label: "Other" },
      ],
      width: "160px",
      fieldMessage: (value) => {
        if (value !== "Freight" && value !== "Duty" && value !== "Other") {
          return { type: "info", text: "Select a valid expense type" };
        }
        return null;
      },
    },
    {
      accessor: "price",
      header: "Price",
      editable: true,
      inputType: "number",
      min: 0,
      placeholder: "0.00",
      width: "100px",
      fieldMessage: (value, row) => {
        const numValue = parseFloat(value);

        if (value && numValue < 0) {
          return { type: "error", text: "Given value cannot be negative" };
        }

        if (row.expenseType === "Freight" && freightAllowance) {
          const total = (row.quantity || 1) * numValue;
          if (total > freightAllowance) {
            return {
              type: "warning",
              text: `Amount exceeds Max. Freight Allowance: ${freightAllowance}`,
            };
          } else {
            return {
              type: "info",
              text: `Max. Freight Allowance: ${freightAllowance}`,
            };
          }
        }

        return null;
      },
    },
    ...(!isCaseData
      ? [
          {
            accessor: "attachments",
            header: "Attachments",
            editable: true,
            inputType: "fileUpload",
            width: "100px",
            onDownload: handleDownloadAttachment,
            fieldMessage: (value, row) => {
              if (row.expenseType === "") {
                return null;
              }

              // Check if attachment exists (File object or attachment metadata)
              const hasAttachment =
                value &&
                (value instanceof File || (typeof value === "object" && value.attachmentId));

              if (value instanceof File) {
                const result = validateAttachmentFile(value);
                if (!result.valid) {
                  return {
                    type: "error",
                    text: result.error,
                  };
                }
              }

              if (hasAttachment) {
                return null;
              }

              if (row.expenseType === "Freight") {
                const total = (row.quantity || 1) * (row.price || 0);
                if (total > freightAllowance) {
                  return {
                    type: "error",
                    text: `Attachment is required`,
                  };
                }
              } else if (row.expenseType === "Duty" || row.expenseType === "Other") {
                return {
                  type: "error",
                  text: `Attachment is required`,
                };
              }

              return null;
            },
          },
        ]
      : []),
    {
      accessor: "quantity",
      header: "Qty",
      editable: false,
      inputType: "number",
      width: "50px",
    },
    {
      accessor: "uom",
      header: "UOM",
      editable: false,
      inputType: "text",
      width: "50px",
    },
    {
      accessor: "total",
      header: "Total",
      editable: false,
      render: (value, row) => {
        const total = (row.quantity || 1) * (row.price || 0);
        const formatted = `${total.toFixed(2)}`;
        return formatted;
      },
      width: "50px",
    },
    {
      accessor: "adjustedAmount",
      header: "Adjusted Amt",
      editable: true,
      inputType: "number",
      render: (value, row) => {
        if (row.total) {
          return `${currencySymbol}${parseFloat(row.total).toFixed(2)}`;
        }
        return `${((row.quantity || 1) * (row.price || 0)).toFixed(2)}`;
      },
      width: "80px",
    },
  ];
};

/**
 * Column definitions for the Labor table
 * Columns: #, Type, Price, Attachments, Quantity, UOM, Total, Adjusted Amount, Actions
 * @param {string} currency - Currency code from account rates API
 */
export const getLaborTableColumns = (
  currency = "",
  machineState = {},
  isFieldServiceJob = "no"
) => {
  const currencySymbol = getCurrencySymbol(currency);
  const isCaseData = machineState?.context?.formData?.isCaseData || false;
  const isFieldServiceByReason =
    machineState?.context?.formData?.problemDescription?.requestReason ===
    REQUEST_REASONS.FIELD_SERVICE;
  const isFieldService = isFieldServiceByReason || isFieldServiceJob === "yes";
  const isNewDefectiveServicePart =
    machineState?.context?.formData?.problemDescription?.requestReason ===
    REQUEST_REASONS.NEW_DEFECTIVE_SERVICE_PART;
  const maxLabourHours = isFieldService
    ? machineState?.context?.formData?.productInformation?.fieldServiceLabourHours || 0
    : machineState?.context?.formData?.productInformation?.partDetails?.maxLabourHours || 0;

  return [
    {
      accessor: "requestedLabourHours",
      header: "Requested Labor Hrs",
      width: "150px",
      editable: !isNewDefectiveServicePart,
      inputType: "number",
      min: 0,
      placeholder: `Max. Labor Hours: ${maxLabourHours}`,
      fieldMessage: (value) => {
        if (isCaseData) {
          return null;
        }
        if (value && (value === "e" || isNaN(value)))
          return {
            type: "info",
            text: "Please enter a valid number",
          };

        const numValue = parseFloat(value);

        if (numValue < 0) {
          return {
            type: "error",
            text: "Given value cannot be negative",
          };
        }

        if (
          maxLabourHours !== null &&
          maxLabourHours !== undefined &&
          numValue > parseFloat(maxLabourHours)
        ) {
          return {
            type: "warning",
            text: `Given value exceeds Max. Labor Hours: ${maxLabourHours}`,
          };
        }
        return null;
      },
    },
    {
      accessor: "actualLabourHours",
      header: "Actual Labor Hrs",
      width: "150px",
      // cellClass: "table-wizard-actions-cell-align-right",
      editable: false,
      inputType: "number",
      render: (value, row) => {
        return `${row.requestedLabourHours || 0}`;
      },
    },
    {
      accessor: "labourChargePerHour",
      header: "Labor Charge Per Hr",
      width: "150px",
      // cellClass: "table-wizard-actions-cell-align-right",
      editable: false,
      inputType: "number",
      render: (value) => {
        return `${currencySymbol}${parseFloat(value || 0).toFixed(2)}`;
      },
    },
    {
      accessor: "adjustedHours",
      header: "Adjusted Hrs",
      width: "90px",
      // cellClass: "table-wizard-actions-cell-align-right",
      editable: false,
      inputType: "number",
      render: (value, row) => {
        if (isCaseData) {
          return `${value?.toString() || 0}`;
        }
        return `${row.requestedLabourHours || 0}`;
      },
    },
    {
      accessor: "adjustedAmount",
      header: "Adjusted Amt",
      width: "90px",
      // cellClass: "table-wizard-actions-cell-align-right",
      editable: false,
      inputType: "number",
      render: (value, row) => {
        if (isCaseData && value !== null && value !== undefined) {
          return `${currencySymbol}${parseFloat(value || 0)?.toFixed(2)}`;
        }
        return `${currencySymbol}${parseFloat((row.requestedLabourHours || 0) * (row.labourChargePerHour || 0)).toFixed(2)}`;
      },
    },
  ];
};

export const chargesTableColumns = getChargesTableColumns("", {});
export const partsTableColumns = getPartsTableColumns("");
export const laborTableColumns = getLaborTableColumns("", {});
export const getDefaultChargeRow = () => ({
  id: `charge-${Date.now()}-${Math.random()}`,
  expenseType: "",
  price: 0,
  attachments: null,
  quantity: 1,
  uom: "",
  total: 0,
  adjustedAmount: 0,
});
