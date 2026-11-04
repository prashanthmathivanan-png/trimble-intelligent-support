import { contactLookupFields } from "../../../ticketsegments/shared/contactLookup/contactLookupFields";

// Compose shared distribution-partner/contact fields for support contact.
export const contactGridFields = [
  ...contactLookupFields("contact"),
  {
    id: "partnerReferenceNumber",
    label: "Partner Reference Number",
    type: "text",
    section: "customer",
    fullWidth: true,
  },
];

// Section metadata for UI organization
export const contactSections = {
  contact: {
    id: "contact",
    title: "Requestor",
  },
  customer: {
    id: "customer",
    title: "Customer",
  },
};
