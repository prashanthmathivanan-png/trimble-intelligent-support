// Static field definitions - event handlers and dynamic data will be attached in the component
export const customerGridFields = [
  // Row 1 - Customer # (ModusWcAutocomplete), Partner Reference # (ModusWcInput), MTP Case Reference # (ModusWcAutocomplete)
  {
    id: "customerNumber",
    label: "Customer #",
    type: "autocomplete",
    iconForSearch: true,
  },
  {
    id: "partnerReferenceNumber",
    label: "Partner Reference #",
    type: "text",
  },
  {
    id: "mtpCaseReferenceNumber",
    label: "MTP Case Reference #",
    type: "autocomplete",
    iconForSearch: true,
  },
];
