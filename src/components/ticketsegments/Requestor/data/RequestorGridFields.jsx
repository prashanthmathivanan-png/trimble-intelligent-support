import { contactLookupFields } from "../../shared/contactLookup/contactLookupFields";

// Compose shared DP/Contact fields + requestor-specific fields
export const requestorGridFields = [
  ...contactLookupFields("requestor"),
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
  {
    id: "partnerReferenceNumber",
    label: "Partner Reference Number",
    type: "text",
    maxLength: 100,
    section: "customer",
    fullWidth: true,
  },
];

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
