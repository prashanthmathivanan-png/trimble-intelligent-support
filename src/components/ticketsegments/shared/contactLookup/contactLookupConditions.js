/**
 * Shared condition rules for Distribution Partner + Contact fields.
 * Both Requestor and ServiceContact compose these into their full matrices.
 */
export const contactLookupConditions = [
  {
    id: "distributionPartnerRequired",
    ruleName: "Distribution Partner is required",
    when: {},
    then: { require: ["distributionPartner"] },
  },
  {
    id: "contactRequired",
    ruleName: "Contact is required",
    when: {},
    then: { require: ["contact"] },
  },
];
