/**
 * Shared field definitions for Distribution Partner + Contact lookup.
 * Both Requestor and ServiceContact consume these via composition.
 *
 * @param {string} section - The section key to assign to fields (e.g. "requestor", "contact")
 * @returns {Array} Field definition objects
 */
export const contactLookupFields = (section = "requestor") => [
  {
    id: "distributionPartner",
    label: "Distribution Partner",
    type: "text",
    iconForSearch: true,
    section,
  },
  {
    id: "distributionPartnerInfo",
    label: "",
    type: "info",
    section,
  },
  {
    id: "contact",
    label: "Contact",
    type: "text",
    iconForSearch: true,
    section,
  },
  {
    id: "contactInfo",
    label: "",
    type: "info",
    section,
  },
];
