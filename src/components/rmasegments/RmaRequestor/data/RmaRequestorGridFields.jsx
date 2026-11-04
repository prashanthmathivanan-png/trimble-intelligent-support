export const rmaRequestorGridFields = [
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
    id: "returnAddress",
    label: "Return Address",
    type: "returnAddressComposite",
    section: "requestor",
    fullWidth: true,
  },
  {
    id: "partnerReferenceNumber",
    label: "Partner Reference Number",
    type: "text",
    maxLength: 100,
    section: "customer",
    fullWidth: true,
  },
];

export const rmaRequestorSections = {
  requestor: {
    id: "requestor",
    title: "Requestor",
  },
  customer: {
    id: "customer",
    title: "Customer",
  },
};
