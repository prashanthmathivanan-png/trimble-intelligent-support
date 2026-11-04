export const rmaCaseTypeGridFields = [
  {
    id: "selectedCaseType",
    label: "Request",
    type: "select",
    options: [],
    iconForDropdown: true,
    section: "caseType",
    fullWidth: true,
  },
  {
    id: "outOfBoxFailure",
    label: "Out of Box Failure/ Failure within 30 Days after Sale?",
    type: "radio",
    section: "caseType",
    required: true,
    fullWidth: true,
    options: [
      { value: true, label: "Yes" },
      { value: false, label: "No" },
    ],
  },
];

export const rmaCaseTypeSections = {
  caseType: {
    id: "caseType",
    title: "Case type",
  },
};
