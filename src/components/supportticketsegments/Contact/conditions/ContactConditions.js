import { contactLookupConditions } from "../../../ticketsegments/shared/contactLookup/contactLookupConditions";

const sharedRequiredFields = [
  ...new Set(contactLookupConditions.flatMap((rule) => rule?.then?.require || [])),
];

// Condition matrix for the Support Ticket "Contact" section.
// Keeps support-specific contactInfo required while sourcing shared base rules.
export const contactConditionMatrix = [
  {
    ruleName: "Base Requirements",
    description: "Distribution Partner and Contact are always required",
    when: {},
    then: {
      require: [...sharedRequiredFields, "contactInfo"],
    },
  },
];
