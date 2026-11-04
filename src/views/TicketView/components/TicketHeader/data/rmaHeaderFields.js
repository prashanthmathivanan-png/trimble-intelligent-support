/**
 * RMA Header Fields
 *
 * View-case header configuration for the RMA family. Repair shows a resolution
 * block plus a warranty-style expense summary; Replace shows resolution/order
 * details only (no expenses). Both subtypes share the `TicketHeader` shell and
 * allow attachment upload regardless of case origin.
 */

export const rmaRepairHeaderSections = {
  resolution: {
    title: "Resolution",
    subsections: {
      default: { title: "" },
    },
  },
  expense: {
    title: "Repair Expense",
    subsections: {
      afterDiscount: {
        title: "Amount Summary",
      },
    },
  },
};

export const rmaRepairHeaderFields = [
  // Resolution Section - Date Information
  {
    id: "dateApprovedAndClosed",
    label: "Date Approved - Date Closed",
    type: "info",
    section: "resolution",
    subsection: "default",
    readonly: true,
  },

  // Resolution Section - Details
  {
    id: "poNumber",
    label: "PO#",
    type: "info",
    section: "resolution",
    subsection: "default",
  },
  {
    id: "serviceCenter",
    label: "Service Center",
    type: "info",
    section: "resolution",
    subsection: "default",
  },
  {
    id: "formOfPayment",
    label: "Form of Payment",
    type: "info",
    section: "resolution",
    subsection: "default",
  },

  // Expense Section - After Discount
  {
    id: "totalParts",
    label: "Total Parts & Accessories Amount",
    type: "info",
    section: "expense",
    subsection: "afterDiscount",
    adjacent: true,
    fullWidth: true,
  },
  {
    id: "totalOtherCosts",
    label: "Total Other Amount",
    type: "info",
    section: "expense",
    subsection: "afterDiscount",
    adjacent: true,
    fullWidth: true,
  },
  {
    id: "totalLabor",
    label: "Total Labor Amount",
    type: "info",
    section: "expense",
    subsection: "afterDiscount",
    customClass: "total-labor-row",
    adjacent: true,
    fullWidth: true,
  },
  {
    id: "totalAmount",
    label: "Total Amount",
    type: "info",
    section: "expense",
    subsection: "afterDiscount",
    adjacent: true,
    adjacentClass: "total-amount-row",
    fullWidth: true,
  },
];

export const rmaReplaceHeaderSections = {
  resolution: {
    title: "Resolution",
    subsections: {
      default: { title: "" },
    },
  },
};

export const rmaReplaceHeaderFields = [
  {
    id: "orderBookedAndClosed",
    label: "Order Booked Date - Date Closed",
    type: "info",
    section: "resolution",
    subsection: "default",
    readonly: true,
  },
  {
    id: "replacementSalesOrder",
    label: "Replacement Sales Order #",
    type: "info",
    section: "resolution",
    subsection: "default",
  },
  {
    id: "replacementPartNumber",
    label: "Replacement Part #",
    type: "info",
    section: "resolution",
    subsection: "default",
  },
  {
    id: "billingSalesOrder",
    label: "Billing Sales Order #",
    type: "info",
    section: "resolution",
    subsection: "default",
  },
  {
    id: "fulfilmentCenter",
    label: "Fulfilment Center",
    type: "info",
    section: "resolution",
    subsection: "default",
  },
  {
    id: "returnSalesOrder",
    label: "Return Sales Order #",
    type: "info",
    section: "resolution",
    subsection: "default",
  },
  {
    id: "instructionDetails",
    label: "Instruction / Details",
    type: "info",
    section: "resolution",
    subsection: "default",
  },
  {
    id: "replacementOrderShippedDate",
    label: "Date/Time Replacement Order Shipped",
    type: "info",
    section: "resolution",
    subsection: "default",
  },
];

export const rmaUpgradeHeaderSections = {
  resolution: {
    title: "Resolution",
    subsections: {
      default: { title: "" },
    },
  },
};

export const rmaUpgradeHeaderFields = [
  {
    id: "orderBookedAndClosed",
    label: "Order Booked Date - Date Closed",
    type: "info",
    section: "resolution",
    subsection: "default",
    readonly: true,
  },
  {
    id: "replacementSalesOrder",
    label: "Replacement Sales Order #",
    type: "info",
    section: "resolution",
    subsection: "default",
  },
  {
    id: "replacementPartNumber",
    label: "Replacement Part #",
    type: "info",
    section: "resolution",
    subsection: "default",
  },
  {
    id: "billingSalesOrder",
    label: "Billing Sales Order #",
    type: "info",
    section: "resolution",
    subsection: "default",
  },
  {
    id: "fulfilmentCenter",
    label: "Fulfilment Center Address",
    type: "info",
    section: "resolution",
    subsection: "default",
  },
  {
    id: "returnSalesOrder",
    label: "Return Sales Order #",
    type: "info",
    section: "resolution",
    subsection: "default",
  },
  {
    id: "instructionDetails",
    label: "Instruction / Details",
    type: "info",
    section: "resolution",
    subsection: "default",
  },
  {
    id: "replacementOrderShippedDate",
    label: "Date/Time Replacement Order Shipped",
    type: "info",
    section: "resolution",
    subsection: "default",
  },
];

export const rmaMisshipmentHeaderSections = {
  resolution: {
    title: "Resolution",
    subsections: {
      default: { title: "" },
    },
  },
};

export const rmaMisshipmentHeaderFields = [
  {
    id: "resolutionDate",
    label: "Resolution Date",
    type: "info",
    section: "resolution",
    subsection: "default",
    readonly: true,
  },
  {
    id: "replacementSalesOrder",
    label: "Replacement Sales Order #",
    type: "info",
    section: "resolution",
    subsection: "default",
  },
  {
    id: "returnSalesOrder",
    label: "Return Sales Order #",
    type: "info",
    section: "resolution",
    subsection: "default",
  },
  {
    id: "fulfilmentCenter",
    label: "Fulfilment Center Address",
    type: "info",
    section: "resolution",
    subsection: "default",
  },
];

export const rmaSalesReturnHeaderSections = {
  resolution: {
    title: "Resolution",
    subsections: {
      default: { title: "" },
    },
  },
};

export const rmaSalesReturnHeaderFields = [
  {
    id: "resolutionDate",
    label: "Resolution Date",
    type: "info",
    section: "resolution",
    subsection: "default",
    readonly: true,
  },
  {
    id: "returnSalesOrder",
    label: "Return Sales Order #",
    type: "info",
    section: "resolution",
    subsection: "default",
  },
  {
    id: "fulfilmentCenter",
    label: "Fulfilment Center Address",
    type: "info",
    section: "resolution",
    subsection: "default",
  },
];

export default {
  rmaRepairHeaderSections,
  rmaRepairHeaderFields,
  rmaReplaceHeaderSections,
  rmaReplaceHeaderFields,
  rmaUpgradeHeaderSections,
  rmaUpgradeHeaderFields,
  rmaMisshipmentHeaderSections,
  rmaMisshipmentHeaderFields,
  rmaSalesReturnHeaderSections,
  rmaSalesReturnHeaderFields,
};
