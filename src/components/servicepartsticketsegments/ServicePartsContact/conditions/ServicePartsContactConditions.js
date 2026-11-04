import { contactLookupConditions } from "../../../ticketsegments/shared/contactLookup/contactLookupConditions";

const RULE_DESCRIPTIONS = {
  distributionPartnerRequired: "Distribution Partner is always required for Service Parts Contact.",
  contactRequired: "Contact is always required for Service Parts Contact.",
};

/**
 * Service Parts Contact condition matrix.
 * Starts from the shared contact lookup rules so DP/Contact stay consistent;
 * extend this array when Service Parts needs Contact-only conditions.
 */
export const servicePartsContactConditionMatrix = contactLookupConditions.map((rule) => ({
  ...rule,
  description: RULE_DESCRIPTIONS[rule.id] || rule.description,
}));
