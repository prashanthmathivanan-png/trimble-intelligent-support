// Static field definitions - event handlers and dynamic data will be attached in the component
// Note: required status is controlled by condition matrix
export const requestorGridFields = [
  // Section 1: Requestor
  {
    id: "distributionPartner",
    label: "Distribution Partner",
    type: "text",
    iconForSearch: true,
    section: "requestor",
  },
  {
    id: "distributionPartnerInfo",
    label: "",
    type: "info",
    section: "requestor",
  },
  {
    id: "contact",
    label: "Contact",
    type: "text",
    iconForSearch: true,
    section: "requestor",
  },
  {
    id: "contactInfo",
    label: "",
    type: "info",
    section: "requestor",
  },
  {
    id: "technicianName",
    label: "Technician Name",
    type: "text",
    iconForSearch: true,
    section: "requestor",
  },
  {
    id: "technicianEmail",
    label: "",
    type: "info",
    section: "requestor",
  },

  // Section 2: Customer
  {
    id: "customerName",
    label: "Customer Name",
    type: "text",
    section: "customer",
  },
  {
    id: "partnerReferenceNumber",
    label: "Partner Reference Number",
    type: "text",
    section: "customer",
  },
];

// Section metadata for UI organization
export const requestorSections = {
  requestor: {
    id: "requestor",
    title: "Requestor",
  },
  customer: {
    id: "customer",
    title: "Customer",
  },
};
