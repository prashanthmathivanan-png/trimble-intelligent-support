/**
 * Configuration for Parts Table and Charges Table in Expenses section
 * This file defines the table columns and their rendering logic
 */

/**
 * Column definitions for the Parts table
 * Columns: #, Part Number, Part Description, Quantity, Price, Requested Total Amount, Return, Part Labour Hours, Type, Actions
 */
export const partsTableColumns = [
  {
    accessor: "partNumber",
    header: "Part Number",
    width: "150px",
    editable: false,
  },
  {
    accessor: "partDescription",
    header: "Part Description",
    width: "250px",
    editable: false,
  },
  {
    accessor: "quantity",
    header: "Quantity",
    width: "100px",
    editable: true,
    inputType: "number",
  },
  {
    accessor: "unitPrice",
    header: "Price",
    width: "120px",
    editable: false,
    render: (value) => {
      const formatted = value ? `€${parseFloat(value).toFixed(2)}` : "€0.00";
      return formatted;
    },
  },
  {
    accessor: "requestedTotalAmount",
    header: "Requested Total Amount",
    width: "180px",
    editable: false,
    render: (value, row) => {
      const total = (row.quantity || 1) * (row.unitPrice || 0);
      const formatted = `€${total.toFixed(2)}`;
      return formatted;
    },
  },
  {
    accessor: "partReturn",
    header: "Return",
    width: "80px",
    editable: false,
  },
  {
    accessor: "partLabourHours",
    header: "Part Labour Hours",
    width: "140px",
    editable: false,
  },
  {
    accessor: "partType",
    header: "Type",
    width: "120px",
    editable: false,
  },
];

/**
 * Transform selected parts from modal to table rows
 * Maps from new API structure to table format
 * @param {Array} selectedParts - Parts selected from the modal
 * @returns {Array} Transformed parts for table display
 */
export const transformPartsFromModal = (selectedParts) => {
  return selectedParts.map((part) => ({
    id:
      part.id ||
      part.servicePartNumber ||
      `part-${Date.now()}-${Math.random()}`,
    partNumber: part.partNumber || part.servicePartNumber || "",
    partDescription: part.partDescription || "",
    quantity: 1, // Default quantity
    unitPrice: 0, // No unit price in new API structure
    requestedTotalAmount: 0, // Will be calculated
    partReturn: part.partReturn || "N",
    partLabourHours: part.partLabourHours || part.labourHours || 0,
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
    id: "businessArea",
    header: "Business Area",
    accessor: "businessArea",
    width: "150px",
  },
  {
    id: "partType",
    header: "Type",
    accessor: "partType",
    width: "120px",
  },
  {
    id: "partLabourHours",
    header: "Labour Hours",
    accessor: "partLabourHours",
    width: "100px",
  },
];

/**
 * Column definitions for the Charges table
 * Columns: #, Type, Price, Attachments, Quantity, UOM, Total, Adjusted Amount, Actions
 */
export const chargesTableColumns = [
  {
    accessor: "expenseType",
    header: "Type",
    width: "150px",
    editable: true,
    inputType: "select",
    options: [
      { value: "", label: "" },
      { value: "Freight", label: "Freight Charge" },
      { value: "Duty", label: "Duty Charge" },
      { value: "Other", label: "Other" },
    ],
  },
  {
    accessor: "price",
    header: "Price",
    width: "150px",
    editable: true,
    inputType: "number",
    placeholder: "0.00",
  },
  {
    accessor: "attachments",
    header: "Attachments",
    width: "120px",
    editable: true,
    inputType: "fileUpload",
  },
  {
    accessor: "quantity",
    header: "Quantity",
    width: "100px",
    editable: true,
    inputType: "number",
  },
  {
    accessor: "uom",
    header: "UOM",
    width: "100px",
    editable: true,
    inputType: "text",
  },
  {
    accessor: "total",
    header: "Total",
    width: "120px",
    editable: false,
    render: (value, row) => {
      const total = (row.quantity || 1) * (row.price || 0);
      const formatted = `${total.toFixed(2)}`;
      return formatted;
    },
  },
  {
    accessor: "adjustedAmount",
    header: "Adjusted Amount",
    width: "150px",
    editable: true,
    inputType: "number",
    render: (value) => {
      const formatted = value ? `€${parseFloat(value).toFixed(2)}` : "0.00";
      return formatted;
    },
  },
];

/**
 * Helper function to get default row for charges table
 */
export const getDefaultChargeRow = () => ({
  id: `charge-${Date.now()}-${Math.random()}`,
  expenseType: "",
  price: 0,
  attachments: "",
  quantity: 1,
  uom: "",
  total: 0,
  adjustedAmount: 0,
});
