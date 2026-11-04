export const upgradeProblemDescriptionConditionMatrix = [
  {
    ruleName: "Base Requirements",
    description: "Only Subject and Description are mandatory for RMA Upgrade.",
    when: {},
    then: {
      require: ["subject", "failureDescription"],
      // `show` (not `optional`) — optional only clears required and does not
      // guarantee visibility when a prior rule already created the field entry.
      show: ["symptom", "failure", "caseReferenceNumber", "files"],
    },
  },
  {
    ruleName: "Hide Attachment Section",
    description: "When the case view is on, hide attachment section",
    when: {
      hideAttachmentSection: true,
    },
    then: {
      hide: ["files"],
    },
  },
];
