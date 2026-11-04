// Static field definitions - event handlers and dynamic data will be attached in the component
export const rmaProductInformationGridFields = [
  // Section 1: Search Fields (Serial Number and Part Number)
  {
    id: "serialNumber",
    label: "Serial Number",
    type: "autocomplete",
    iconForSearch: true,
    section: "search", // Group identifier
    size: "sm",
    maxLength: 255,
  },
  {
    id: "partNumber",
    label: "Part Number/Service Part Number",
    type: "autocomplete",
    iconForSearch: true,
    section: "search", // Group identifier
    maxLength: 255,
  },

  // Section 1.5: Sales Order Input
  {
    id: "salesOrderNumber",
    label: "Sales Order Number",
    type: "text",
    section: "salesOrder", // Group identifier
  },

  // Section 1.6: Expired Warranty -- Alert + Date Received + Eligibility
  {
    id: "dateReceived",
    label: "Please confirm the exact received date",
    type: "date",
    section: "expiredWarranty",
    required: true,
  },

  // Section 2: Product Details
  {
    id: "productName",
    label: "Product Name",
    type: "info",
    bordered: false,
    disabled: true,
    section: "details",
  },
  {
    id: "productDescription",
    label: "Product Description",
    type: "info",
    bordered: false,
    disabled: true,
    section: "details",
  },
  {
    id: "salesOrder",
    label: "Sales Order #",
    type: "info",
    bordered: false,
    disabled: true,
    section: "details",
  },
  {
    id: "businessArea",
    label: "Business Area",
    type: "info",
    bordered: false,
    disabled: true,
    section: "details",
  },

  // Section 3: Warranty Information
  {
    id: "contractType",
    label: "Contract Type",
    type: "info",
    bordered: false,
    disabled: true,
    section: "warranty",
  },
  {
    id: "policyType",
    label: "",
    type: "policybadge",
    startDateField: "warrantyStartDate",
    endDateField: "warrantyEndDate",
    section: "warranty",
  },
  {
    id: "planType",
    label: "Plan Type",
    type: "info",
    bordered: false,
    disabled: true,
    section: "warranty",
  },
];

// Section metadata for UI organization
export const rmaProductInformationSections = {
  search: {
    id: "search",
    title: "Help us find your device on our database",
    description: null, // No description for this section
  },
  salesOrder: {
    id: "salesOrder",
    title: "",
    description: null,
  },
  expiredWarranty: {
    id: "expiredWarranty",
    title: "",
    description: null,
  },
  details: {
    id: "details",
    title: "Product Information",
    description: null,
    showStatusBadges: true, // Show status badges for this section
  },
  warranty: {
    id: "warranty",
    title: "Warranty Information",
    description: null,
  },
};
