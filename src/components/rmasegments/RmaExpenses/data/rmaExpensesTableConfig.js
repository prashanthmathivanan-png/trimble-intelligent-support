/**
 * Read-only table column definitions for the RMA Repair view-case expense section.
 */

const getCurrencySymbol = (currency = "") => {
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

const formatCurrency = (currency, value) => {
  const numeric = parseFloat(value);
  const amount = Number.isFinite(numeric) ? numeric : 0;
  return `${getCurrencySymbol(currency)}${amount.toFixed(2)}`;
};

const formatWarrantyLabel = (value) => {
  if (value === true) return "Yes";
  if (value === false) return "No";
  return "-";
};

const formatHours = (value) => {
  if (value === null || value === undefined || value === "") return "-";
  const numeric = parseFloat(value);
  return Number.isFinite(numeric) ? numeric.toFixed(2) : "-";
};

export const getRmaPartsTableColumns = (currency = "") => [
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
    editable: false,
  },
  {
    accessor: "unitPrice",
    header: "Price",
    width: "80px",
    editable: false,
    render: (value) => formatCurrency(currency, value),
  },
  {
    accessor: "totalPartCost",
    header: "Ext. Price",
    width: "90px",
    editable: false,
    render: (value) => formatCurrency(currency, value),
  },
  {
    accessor: "isWarrantable",
    header: "Under Warranty",
    width: "110px",
    editable: false,
    render: (value) => formatWarrantyLabel(value),
  },
  {
    accessor: "partType",
    header: "Type",
    width: "100px",
    editable: false,
  },
];

export const getRmaLaborTableColumns = (currency = "") => [
  {
    accessor: "laborHours",
    header: "Labor Hrs",
    width: "90px",
    editable: false,
    render: (value) => formatHours(value),
  },
  {
    accessor: "labourChargePerHour",
    header: "Labor Charge Per Hr",
    width: "140px",
    editable: false,
    render: (value) => formatCurrency(currency, value),
  },
  {
    accessor: "isWarrantable",
    header: "Warranty",
    width: "90px",
    editable: false,
    render: (value) => formatWarrantyLabel(value),
  },
  {
    accessor: "totalLaborCost",
    header: "Total Labor Cost",
    width: "110px",
    editable: false,
    render: (value) => formatCurrency(currency, value),
  },
];

export const getRmaChargesTableColumns = (currency = "") => [
  {
    accessor: "expenseType",
    header: "Type",
    width: "160px",
    editable: false,
  },
  {
    accessor: "total",
    header: "Total",
    width: "100px",
    editable: false,
    render: (value) => formatCurrency(currency, value),
  },
];
