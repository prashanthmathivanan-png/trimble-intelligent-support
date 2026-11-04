import { attachmentFieldConfig } from "../../../ticketsegments/shared/attachments/attachmentFieldConfig";

export const ORDER_REFERENCE_TYPE = {
  SALES_ORDER: "salesOrder",
  PURCHASE_ORDER: "purchaseOrder",
};

/** Columns for the read-only order-lines table shown after a successful SO/PO lookup (Figma). */
export const ORDER_REFERENCE_LINE_COLUMNS = [
  { id: "itemName", header: "Item Name", accessor: "itemName" },
  { id: "lineStatus", header: "Line Status", accessor: "lineStatus" },
  { id: "qty", header: "Qty", accessor: "qty", width: "80px" },
  { id: "scheduledShipDate", header: "Scheduled Ship Date", accessor: "scheduledShipDate" },
  { id: "actualShipDate", header: "Actual Ship Date", accessor: "actualShipDate" },
];

export const servicePartsSupportProblemGridFields = [
  {
    id: "orderReferenceType",
    label: "Order Reference Type",
    type: "radio",
    options: [
      { value: ORDER_REFERENCE_TYPE.SALES_ORDER, label: "Sales order" },
      { value: ORDER_REFERENCE_TYPE.PURCHASE_ORDER, label: "Purchase Order" },
    ],
    section: "problem",
    fullWidth: true,
  },
  {
    id: "orderReferenceNumber",
    label: "Sales Order Number",
    type: "text",
    section: "problem",
    fullWidth: true,
    required: false,
  },
  {
    id: "orderLines",
    type: "readOnlyTable",
    section: "problem",
    fullWidth: true,
    columns: ORDER_REFERENCE_LINE_COLUMNS,
    testId: "order-reference-lines-table",
    ariaLabel: "Order reference line items",
  },
  {
    id: "serviceParts",
    label: "Service Part Number",
    type: "chipsInput",
    chipLabelKey: "partNumber",
    placeholder: "",
    section: "problem",
    fullWidth: true,
  },
  {
    id: "subject",
    label: "Subject",
    type: "textarea",
    section: "problem",
    fullWidth: true,
    maxLength: 255,
    rows: 3,
  },
  {
    id: "description",
    label: "Description",
    type: "textarea",
    section: "problem",
    fullWidth: true,
    maxLength: 32000,
    rows: 3,
  },
  attachmentFieldConfig({ section: "attachments" }),
];

export const servicePartsSupportProblemSections = {
  problem: { id: "problem", title: "" },
  attachments: { id: "attachments", title: "" },
};
