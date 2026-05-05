// Static field definitions - event handlers and dynamic data will be attached in the component
export const productInformationGridFields = [
  // Row 1
  {
    id: "serialNumber",
    label: "Serial Number",
    type: "text",
    required: true,
    //   iconForSearch: true,
  },
  {
    id: "businessArea",
    label: "Business Area",
    type: "text",
    bordered: false,
    disabled: true,
  },
  {
    id: "productName",
    label: "Product Name",
    type: "text",
    bordered: false,
    disabled: true,
  },

  // Row 2
  {
    id: "partNumber",
    label: "Part number",
    type: "autocomplete",
    required: true,
    iconForSearch: true,
  },
  {
    id: "salesOrder",
    label: "Sales Order #",
    type: "text",
    bordered: false,
    disabled: true,
  },
  {
    id: "productDescription",
    label: "Product Description",
    type: "text",
    bordered: false,
    disabled: true,
  },

  // Row 3
  {
    id: "atlasCaseNumber",
    label: "Atlas Case #",
    type: "autocomplete",
    iconForDropdown: true,
  },
  {
    id: "contractType",
    label: "Contract Type",
    type: "text",
    bordered: false,
    disabled: true,
  },
  {
    id: "planType",
    label: "Plan Type",
    type: "text",
    bordered: false,
    disabled: true,
  },

  // Row 4
  {
    id: "policyType",
    label: "Policy Type & Number",
    type: "text",
    bordered: false,
    disabled: true,
  },
  {
    id: "serialNumberStatus",
    label: "Serial Number Status",
    type: "text",
    bordered: false,
    disabled: true,
  },
  {
    id: "registrationStatus",
    label: "Registration Status",
    type: "text",
    bordered: false,
    disabled: true,
  },

  // Row 5
  {
    id: "dateReceived",
    label: "Date Received",
    type: "date",
  },
  {
    id: "dateRepaired",
    label: "Date Repaired",
    type: "date",
  },
  {
    id: "dateReturned",
    label: "Date Returned",
    type: "date",
  },
];
