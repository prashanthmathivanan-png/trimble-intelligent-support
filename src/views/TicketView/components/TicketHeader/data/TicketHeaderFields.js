export const ticketHeaderSections = {
  resolution: {
    title: "Resolution",
    subsections: {
      dateInfo: {
        title: "Date Information",
      },
      repairDetails: {
        title: "Repair Details",
      },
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

export const ticketHeaderFields = [
  // Resolution Section - Date Information
  {
    id: "dateApprovedAndClosed",
    label: "Date Approved - Date Closed",
    type: "info",
    section: "resolution",
    subsection: "dateInfo",
    readonly: true,
  },

  // Resolution Section - Repair Details
  {
    id: "additionalComments",
    label: "Additional Comments",
    type: "info",
    section: "resolution",
    subsection: "repairDetails",
    fullWidth: true,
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
