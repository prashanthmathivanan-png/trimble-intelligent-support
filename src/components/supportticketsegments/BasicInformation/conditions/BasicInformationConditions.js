import { isLimitedSupportCaseView } from "../../Problem/conditions/ProblemConditions";

// Condition matrix for the Support Ticket "Basic Information" section.
// PRD FR-1: Business Sector and Core Application are mandatory base fields for all industries.
export const basicInformationConditionMatrix = [
  {
    ruleName: "Base Requirements",
    description: "Business Sector and Core Application are always required",
    when: {},
    then: {
      require: ["businessSector", "coreApplication"],
    },
  },
  {
    ruleName: "Limited Support Case",
    description: "Business Sector and Core Application are hidden in limited support case view",
    when: {
      isCaseData: isLimitedSupportCaseView,
    },
    then: {
      hide: ["businessSector", "coreApplication"],
    },
  },
  // TODO: businessSector-driven rules to be added when advanced PRD behavior is implemented:
  // - Trimble Advanced Positioning (FR-4): auto-populate Core Application = "Realtime Networks".
  // - Geospatial (FR-5/FR-6): optional Product Name (coreApplication-scoped) + Serial/Part either-or.
  // - Civil Construction (FR-7): coreApplication-driven additional field matrix (Appendix B).
];
